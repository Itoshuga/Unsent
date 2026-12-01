# Stack technique proposée

Statut : préproduction validée et socle installé en phase 1. Les arbitrages de préproduction ci-dessous conservent leurs motivations ; les versions effectivement verrouillées et vérifiées sont précisées à la fin de ce document.

## Choix et introduction progressive

| Technologie | Décision et besoin | Introduction |
| --- | --- | --- |
| Next.js App Router + React | Retenus : catalogue indexable côté serveur, routes authentifiées et outils interactifs côté client dans une application | Phase 1 |
| TypeScript strict | Retenu : contrats métier, types inférés des validations aux frontières ; `noUncheckedIndexedAccess`, aucun `any` implicite | Phase 1 |
| Tailwind CSS | Retenu pour appliquer des tokens CSS sémantiques communs ; pas de composants génériques imposés | Phase 1 |
| Supabase PostgreSQL/Auth/Storage | Retenus : intégrité transactionnelle, authentification et contrôle des médias, avec adaptateurs isolés | Client Auth et base locale en phase 1 ; Storage en phase 3 |
| Zod | Retenu pour valider imports, commandes, formats versionnés et données serveur ; pas de dépendance à React | Phase 1, schémas métier en phase 2 |
| IndexedDB + `idb` | Retenus : transactions locales et migrations ; petit adaptateur Promise pour éviter de réécrire cette plomberie | Fondations en phase 1, progression complète en phase 6 |
| React Flow (`@xyflow/react`) | Retenu exclusivement comme vue manipulable d’une scène ; aucune donnée React Flow dans le format publié | Phase 4 |
| Zustand | Retenu pour sélection, panneaux et projections réactives du Studio ; aucun store global serveur ni seconde vérité métier | Phase 4, seulement si l’état partagé le justifie |
| Lucide React | Retenu pour les icônes fonctionnelles, imports nommés ; identité du téléphone dessinée séparément | Phase 1 |
| Motion | Différé : CSS suffit aux premiers états ; ajout uniquement pour transitions nécessitant orchestration/interruption | Phase 5, sur besoin mesuré |
| Web Audio / élément audio natif | Retenus pour effets courts et vocaux ; démarrage après geste utilisateur, transcription obligatoire | Phase 5 |
| Howler.js | Non retenu au départ ; réévaluation si orchestration audio multiplateforme dépasse l’adaptateur natif | Après preuve d’un besoin |
| Supabase Realtime | Non retenu au départ : la synchronisation à la reprise et par lots suffit ; pas de coédition temps réel initiale | Nouvelle décision si nécessaire |
| Vitest + Testing Library + Playwright | Retenus : métier sans navigateur, interactions accessibles, parcours réels multi-navigateurs | Phase 1 puis enrichissement par phase |
| ESLint + Prettier | Retenus : règles d’import et qualité, formatage automatisé ; deux commandes distinctes du build | Phase 1 |
| npm | Retenu : un gestionnaire standard, un seul `package-lock.json`, `npm ci` en CI ; pas de workspace multiple nécessaire | Phase 1 |

`idb` est le seul ajout à la proposition de référence. Son périmètre est strictement limité à l’adaptateur IndexedDB. Aucun ORM, framework de microservices, moteur de scripting, CRDT ou bus distant n’est nécessaire au premier socle.

## Compatibilité et versions

Base candidate : **Node.js 24 LTS**, plutôt que la nouvelle ligne 26, pour la maturité de l’écosystème. Les deux lignes sont indiquées LTS par le [calendrier Node.js](https://nodejs.org/en/about/previous-releases). Le patch exact sera figé au démarrage.

La documentation consultée affiche Next.js **16.4.6**, qui requiert Node ≥20.9 ; ce minimum ne constitue pas un choix de runtime maintenu. La documentation React affiche **19.3**. Proposition : Next 16, React/React DOM 19 de version identique, à confirmer avec les peer dependencies de la version Next publiée. Sources : [installation Next.js](https://nextjs.org/docs/app/getting-started/installation), [versions React](https://react.dev/versions).

Tailwind **4** impose un socle navigateur plus exigeant que Next seul : Chrome/Edge ≥111, Firefox ≥128, Safari ≥16.4. Politique produit proposée : deux dernières versions stables des quatre navigateurs à la recette, Firefox ESR actif, et ces planchers techniques ; versions exactes consignées dans chaque rapport de recette. Les fonctions CSS supplémentaires sont soumises à détection et alternative. Source : [compatibilité Tailwind](https://tailwindcss.com/docs/compatibility).

Zod **4** est stable selon sa [documentation](https://zod.dev/). Le manifeste de développement consulté de React Flow indique **13.0.3** ; il n’établit pas à lui seul la version publiée npm. Aucun couplage à la seule majeure 12 n’est donc prescrit. La version installée sera choisie en phase 4 en fonction de React et de ses migrations. Source : [manifeste officiel React Flow](https://raw.githubusercontent.com/xyflow/xyflow/main/packages/react/package.json).

La documentation actuelle de Vitest demande Node ≥22.12 et Vite ≥6.4 : Node 24 satisfait le plancher déclaré, sans prouver toute la chaîne de compilation. Vite restera un outil de tests, Next conservant sa compilation. Source : [guide Vitest](https://vitest.dev/guide/).

Les autres versions exactes ne sont volontairement pas inventées. Les branches `main`/`canary` consultées sont des sources évolutives, pas un lockfile ni une preuve de version distribuée. La base PostgreSQL utilisera une version effectivement offerte et maintenue par Supabase, identique localement et dans l’environnement de validation ; ne pas choisir la dernière majeure PostgreSQL indépendamment du fournisseur.

Avant chaque première installation :

1. Relever version publiée stable, date, `engines`, `peerDependencies`, changelog et avis de sécurité officiels.
2. Vérifier la combinaison Next/React/TypeScript/ESLint, puis chaque paquet ajouté ; refuser les options contournant les conflits de peers.
3. Vérifier licence du paquet distribué et transitives, noter URL/tag et décision dans l’inventaire.
4. Verrouiller versions et runtime, générer un seul lockfile ; exécuter typage, lint, tests et build de production.
5. Tester Auth SSR et un parcours mobile. Mettre à jour ce document avec les versions réellement éprouvées.

Les patchs de sécurité pourront faire évoluer cette base avant toute installation. Ni la préproduction ni une plage semver ne garantissent l’absence de vulnérabilité.

## Alternatives étudiées

| Alternative | Intérêt | Arbitrage |
| --- | --- | --- |
| React + Vite en SPA | Outillage simple et excellent pour un éditeur seul | Next retenu pour catalogue public, métadonnées et frontière serveur ; le moteur demeure extractible |
| Backend Node dédié / NestJS | Contrôle détaillé de l’API | Coût opérationnel prématuré ; services applicatifs Next + transactions PostgreSQL suffisants |
| Firebase / base documentaire | Services intégrés et accès client | Relations, publications cohérentes et conflits plus naturels à exprimer en PostgreSQL |
| Canvas maison | Contrôle graphique total | Coût tactile, sélection et accessibilité ; React Flow évite de reconstruire les primitives |
| Redux Toolkit | Cadre de gestion d’état structuré | Les commandes métier et le moteur sont déjà indépendants ; Zustand suffit aux interactions complexes |
| Dexie | Requêtes et outils IndexedDB riches | `idb` suffit au journal indexé et aux transactions ; pas deux wrappers simultanés |
| Tailwind 3 / CSS seul | Support de navigateurs plus anciens / dépendance moindre | Tailwind 4 retenu si planchers acceptés ; tokens CSS préservent la possibilité de retrait |
| CRDT / coédition | Fusion collaborative fine | Hors premier périmètre ; contrôle de révision explicite préférable à une fusion narrative incorrecte |

## Déploiement envisagé

Application Next sur runtime Node, hébergeable sans service Vercel propriétaire indispensable ; Supabase managé envisagé, région européenne à valider avant création. Développement et CI sur base locale isolée, production distincte. Les routes Studio/Player ne préchargent pas les dépendances de l’autre. Aucun hébergeur ni offre payante n’est souscrit en phase 0.

## Socle éprouvé en phase 1

Métadonnées npm consultées avant installation : versions publiées, engines, peer dependencies et licences ; installation sans option de contournement des conflits. Le lockfile reste la référence de toutes les versions exactes.

| Ensemble | Versions installées |
| --- | --- |
| Runtime | Node 24.23.0, npm 11.21.3 |
| Framework | Next 16.4.6, React et React DOM 19.3.1 |
| Langage/lint | TypeScript 6.0.3, typescript-eslint 8.74.0, ESLint 10.16.0, Prettier 3.10.1 |
| Styles/icônes | Tailwind/PostCSS 4.3.5, Lucide React 1.85.0 |
| Backend | Supabase JS 2.120.0, SSR 0.12.7, CLI 3.4.0, PostgreSQL local 17 |
| Contrats/stockage | Zod 4.6.7, idb 8.0.4 |
| Tests | Vitest 5.1.2, Testing Library React 16.3.3, jsdom 31.0.1, Playwright 1.65.1 |

TypeScript 7 est hors de la plage déclarée par typescript-eslint 8.74.0 (`<6.1`). Le preset `eslint-config-next` tirait un plugin React incompatible avec ESLint 10 ; ESLint 9 était signalé hors support. Le preset est donc remplacé par les plugins maintenus Next, TypeScript et React Hooks configurés explicitement, avec leurs règles recommandées et Core Web Vitals. Aucun override de peer ni désactivation d’une vérification pour masquer une erreur.

`server-only` protège les modules de configuration et d’accès serveur ; il répond à un besoin réel de séparation des bundles. React Flow, Zustand, Motion, Howler et Realtime ne sont pas installés/activés. Les vérifications effectives et limites sont consignées dans [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md).
