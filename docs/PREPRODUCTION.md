# Dossier de préproduction — Phase 0

Date : 1 décembre 2026. **Statut : phase 0 validée par l’utilisateur, qui a autorisé la phase 1.** Ce dossier conserve l’analyse et le point d’arrêt de préproduction ; l’état courant est dans [PROGRESS.md](PROGRESS.md). La vision officielle reste [AGENTS.md](../AGENTS.md), lu intégralement, sans modification de ses exigences. Les choix étaient des propositions à la livraison initiale ; leurs versions effectivement installées sont maintenant documentées dans STACK.

## Conclusions

Le dépôt est vide sur le plan applicatif : un seul document de vision, aucune dépendance, ressource ou configuration, aucun historique Git initial. Il n’existe donc aucune architecture à migrer. Cette mission crée exclusivement une base documentaire et son historique local.

La stack de référence convient à un premier produit à condition de garder le moteur pur et le chargement ciblé. Proposition : Next.js/React/TypeScript strict, tokens CSS/Tailwind, Supabase PostgreSQL/Auth/Storage et IndexedDB. React Flow, Zustand et éventuellement Motion sont introduits au moment de leur besoin. `idb` est un ajout limité à la plomberie transactionnelle. Realtime, Howler, paiements et coédition ne sont pas requis au socle.

L’application commence comme monolithe modulaire. Un document narratif versionné et des registres métier/UI séparés permettent au canvas, à la séquence, au Player et au simulateur d’utiliser la même logique. Les scènes constituent l’unité de chargement et de sauvegarde de graphe ; le layout est indépendant.

La progression associe événements, état et outbox dans une transaction locale avant confirmation visuelle. La sync utilise des reçus idempotents et un head attendu ; un conflit conserve les branches. Les publications figent graphes et variantes média et ne modifient jamais automatiquement une partie en cours. Les chapitres futurs se branchent à des continuations stables.

## Couverture des 17 livrables de la section 46

| N° | Livrable | Référence principale |
| --- | --- | --- |
| 1 | Analyse du dépôt, Git et limites constatées | [AUDIT.md](AUDIT.md) |
| 2 | Validation argumentée de stack et alternatives | [STACK.md](STACK.md), [LICENSES.md](LICENSES.md) |
| 3 | Architecture générale et domaines | [ARCHITECTURE.md](ARCHITECTURE.md) |
| 4 | Structure cible progressive du projet | [ARCHITECTURE.md](ARCHITECTURE.md) |
| 5 | Architecture détaillée du moteur | [NARRATIVE_ENGINE.md](NARRATIVE_ENGINE.md) |
| 6 | Contrat d’interface des blocs | [BLOCK_SYSTEM.md](BLOCK_SYSTEM.md) |
| 7 | Format narratif versionné et exemple | [STORY_FORMAT.md](STORY_FORMAT.md) |
| 8 | Modèle de données préliminaire | [DATABASE.md](DATABASE.md) |
| 9 | Sauvegarde, reprise, sync et conflits | [PERSISTENCE.md](PERSISTENCE.md) |
| 10 | Publication, immutabilité et versions | [PUBLICATION.md](PUBLICATION.md) |
| 11 | Création desktop/mobile, téléphone | [STUDIO.md](STUDIO.md), [PLAYER.md](PLAYER.md) |
| 12 | Direction graphique et tokens | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| 13 | Sécurité, permissions et préparation modération | [SECURITY.md](SECURITY.md) |
| 14 | Tests, appareils et budgets mesurables | [TEST_STRATEGY.md](TEST_STRATEGY.md) |
| 15 | Risques, coûts de volume et preuves attendues | [RISKS.md](RISKS.md) |
| 16 | Premier périmètre jouable et recette éditoriale | [GAME_DESIGN.md](GAME_DESIGN.md) |
| 17 | Roadmap réaliste, dépendances et critères de passage | [ROADMAP.md](ROADMAP.md) |

Les décisions majeures sont consignées dans [ADR 0001](decisions/0001-modular-web-architecture.md), [ADR 0002](decisions/0002-shared-deterministic-runtime.md) et [ADR 0003](decisions/0003-durable-progression-and-releases.md). L’état de reprise de mission est dans [PROGRESS.md](PROGRESS.md).

## Conformité à la vision

| Sections d’AGENTS.md | Prise en compte et limites de phase |
| --- | --- |
| 1–5 : vision, inspirations, piliers, qualité, plateformes | Identité originale, architecture commune et parc de recette ; aucun actif copié |
| 6–7 : stack et domaines | Stack argumentée, installation progressive, monolithe modulaire et dépendances contrôlées |
| 8–12 : histoires, chapitres, Studio, canvas et rédaction | Format partagé, scènes chargées séparément, commandes et projections canvas/séquence |
| 13–18 : blocs, moteur, personnages, conversations et variables | Registres séparés, état sérialisable, conditions structurées, définitions séparées des mutations de jeu |
| 19–22 : smartphone, immersion, sauvegarde et simulation | Applications modulaires, rythme accessible, journal transactionnel et même moteur isolé en simulation |
| 23–25 : validation, médias et publication | Diagnostics localisés, variantes retenues, préparation privée et release immuable |
| 26–28 : communauté, bibliothèque et comptes | Domaines/modèle prévus, Auth en phase 1, découverte en phase 7, données publiques/privées séparées |
| 29–32 : mobile, design, langues et accessibilité | Séquence mobile, téléphone bord à bord, tokens clair/sombre, FR/EN séparé du contenu, cible WCAG |
| 33–36 : données, sécurité, modération et licences | Relationnel/JSONB raisonné, RLS, droits médias, inventaire candidat et ouverture conditionnée |
| 37–39 : performances, tests et administration | Appareils/budgets, tests d’interruption/RLS, audit et restauration, aucune performance prétendue mesurée |
| 40–41 : statistiques et économie | Différées, sans collecte privée injustifiée, paiement ou mécanisme artificiel |
| 42–44 : développement, Git et documentation | Aucun code d’application, commits locaux cohérents en anglais, document de vision inchangé |
| 45–47 : phases et première mission | 17 livrables documentaires, arrêt avant phase 1 ; finition et tests inscrits aux critères |

## Alternatives et risques qui structurent la proposition

SPA Vite, backend dédié, base documentaire, canvas maison et coédition CRDT sont étudiés dans [STACK.md](STACK.md). Ils sont écartés au premier socle pour leur coût ou leur inadéquation aux besoins présents ; les contrats portables permettent une réévaluation justifiée.

Les risques dominants sont le volume fonctionnel, la fiabilité des reprises, les conflits de progression, la confidentialité des contenus, le mobile réel et le coût de conservation des médias/releases. Ils déterminent l’ordre des preuves et la première tranche privée. Ni un schéma bien documenté ni une liste de technologies ne prouvent encore le comportement du produit.

## Décisions à valider à la clôture

| Décision attendue | Proposition |
| --- | --- |
| Socle technique et architecture | Monolithe Next/Supabase ; moteur pur ; IndexedDB + `idb` ; versions exactes éprouvées en phase 1 |
| Compatibilité | Navigateurs modernes, planchers liés à Tailwind 4 et parc réel proposé ; anciens navigateurs hors garantie initiale |
| Périmètre jouable | Tranche privée de phase 6 décrite dans GAME_DESIGN ; Community ensuite, ouverture publique après modération |
| Sauvegarde et versions | Pas de conflit silencieux, conservation des branches ; maintien sur release fixée et migrations explicites |
| Direction graphique | Palette papier/graphite et vert, sobriété, téléphone original, thèmes clair/sombre |
| Démarrage de phase 1 | Autorisation distincte après revue du dossier ; le socle technique seul décrit dans ROADMAP |

Le nom commercial, licence du code original, budget d’hébergement, équipe/calendrier, région de données, conditions juridiques et éventuelle monétisation restent des décisions de propriétaire. Ils n’empêchent pas la préparation locale du socle une fois autorisée, mais conditionnent les engagements externes et la diffusion. Aucun choix n’est imposé par une création de service pendant cette mission.

## Point d’arrêt

Phase 0 documentaire terminée, validation utilisateur attendue. Aucune application initialisée, aucun paquet installé, aucun moteur/Studio/Player développé, aucune base distante créée, aucun push ou déploiement. La prochaine intervention doit d’abord prendre connaissance de cette validation et de [PROGRESS.md](PROGRESS.md), sans supposer que la livraison du dossier autorise la phase 1.
