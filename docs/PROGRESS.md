# État du projet

Dernière mise à jour : 1 décembre 2026.

## Phase actuelle

**Phase 3 — gestion des histoires en cours.** La demande « en attendant passe à l’étape suivante » valide le passage après la phase 2 et les corrections Auth. Le périmètre couvre les brouillons, chapitres/scènes, personnages/conversations/variables et une bibliothèque d’images privées ; le Studio et le Player restent hors périmètre. L’utilisateur demande des commits/pushes progressifs directement sur `main`, branche locale suivie et branche distante par défaut confirmée.

Premier jalon : modèle de brouillon distinct du document exécutable, commandes pures de gestion, duplication/remappage, protections des références et patch des seules lignes modifiées. Neuf tests dédiés passent ; les adaptateurs de persistance et écrans sont en cours, pas encore présentés comme opérationnels. Les vérifications d’authentification de cette phase utilisent la stack locale isolée, sans relancer les tentatives de connexion du propriétaire sur le backend hébergé.

Deuxième jalon : schéma normalisé et RPC transactionnelles testés sur la vraie API locale (isolation A/B, refus des écritures directes, CAS concurrent, rollback et reçus idempotents). Chargement du brouillon dans un seul snapshot SQL, liste paginée et adaptateur typé ; reprise d’une réponse perdue avant contrôle de révision. **60 tests unitaires** passent, ainsi que lint/typage ; audit SQL local sans issue. Migration distante et écrans encore à intégrer. Une stack locale indépendante sans métadonnées de liaison est utilisée car le cache de service distant PostgREST 17.1 n’a pas d’image Docker correspondante disponible.

Troisième jalon : traitement Sharp vérifié par 21 cas réels et migration d’images privées installée sur une base de tests neuve. Bucket privé, écritures réservées au traitement serveur, liaisons par histoire, déduplication et suppression réessayable avec protection des références. Les trois suites d’intégration API/Storage passent ; audit SQL local sans issue. Le secret média serveur est configuré dans `.env.local` ignoré, permissions `0600`, jamais envoyé au navigateur. Les écrans sont en recette ; le déploiement des deux migrations hébergées attend cette recette.

**Complément accueil demandé pendant la phase 3.** Logo fourni intégré, refonte éditoriale FR/EN sur ordinateur/mobile, avec actions serveur adaptées à la session. Pas d’invitation à s’inscrire pour les membres connectés. Le fragment de fiction reste une illustration ; aucune histoire jouable n’est annoncée disponible. Vérifications visuelles locales et scénario E2E connecté/déconnecté ajoutés ; validation CI à suivre.

**Complément terminé : liaison Supabase hébergée.** À la demande du propriétaire, l’application utilise désormais le projet existant `iwuzsagrzmyxnpcsapzt` en ligne. Migration des profils appliquée, RLS et Auth contrôlés, configuration publique dans `.env.local` ignoré. Les liens standards PKCE sont maintenant pris en charge ; pas de changement de forfait. Le propriétaire a choisi de configurer le SMTP plus tard. Deux comptes synthétiques ont vérifié Auth/API/RLS et connexion/profil/déconnexion dans Chromium, puis ont été supprimés. Les preuves locales antérieures restent historiques ; le développement applicatif cible le backend hébergé, les tests automatisés conservent une base locale isolée. Ce jalon précède la phase 3 en cours. Décision et limites : [ADR 0004](decisions/0004-hosted-supabase-development.md).

**Correction du retour d’e-mail.** Le propriétaire signale un rejet après confirmation depuis le même navigateur sur localhost. Les journaux hébergés montrent une confirmation acceptée avant le retour, sans échange de code correspondant ; aucune donnée de compte n’est modifiée pour ce diagnostic. Un défaut est reproduit avec le vrai SDK : le rafraîchissement préalable d’une session invalide efface aussi le vérificateur PKCE avant le callback. Le proxy laisse désormais le callback vérifier son code en premier, tout en conservant les contrôles d’identité ensuite et le rafraîchissement sur les autres routes. Le retour propose une connexion par mot de passe si le contexte a déjà disparu, sans prétendre qu’une session ou une confirmation a été obtenue. **49 tests unitaires passent localement**, avec format/lint/typage strict. La suite [Quality](https://github.com/Itoshuga/Unsent/actions/workflows/quality.yml) compte désormais **28 E2E** : les deux scénarios supplémentaires (ancienne session invalide et contexte perdu) sont chacun exécutés sur Chromium, Firefox, WebKit et mobile WebKit. Le test du cookie échoue avant correction puis passe après ; le SDK Auth n’y est pas mocké. Voir le complément de l’[ADR 0004](decisions/0004-hosted-supabase-development.md) pour les limites du diagnostic.

## Réalisations

- Phases 0/1 : préproduction, socle Next/React/TypeScript strict, design system initial FR/EN, authentification/profil privé Supabase local, préférences transactionnelles IndexedDB et infrastructure de tests/CI. Les preuves et limites restent dans [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md).
- Phase 2 : format de graphe JSON strict indépendant du layout, registre métier extensible et huit modules v1 ; variables typées/scopées, expressions structurées, branches et convergence.
- Runtime pur : état versionné/figé, commandes validées, événements ordonnés, reçus idempotents, messages dans plusieurs conversations, transitions interchapitres, délais actifs/absolus et pauses, fins/continuations, erreurs atomiques et budget anti-boucle.
- Checkpoints JSON : validation de forme, identité/version, références, portées, attentes, messages et reçus ; reprise déterministe sans navigateur. Source en mémoire, compilation par scène à la demande.
- Aucun ajout de dépendance, écran de gestion d’histoire/Studio/Player, migration SQL ou service distant en phase 2. `AGENTS.md` inchangé.

Les livrables de préproduction restent indexés dans [PREPRODUCTION.md](PREPRODUCTION.md). Lire le [contrat moteur](NARRATIVE_ENGINE.md), le [registre](BLOCK_SYSTEM.md), le [format](STORY_FORMAT.md), le [bilan de recette de phase 2](PHASE_2_REVIEW.md) et le [guide de développement](DEVELOPMENT.md) pour reprendre.

## Vérifications

`npm run check` réussi localement : format, lint sans avertissement, typage strict, compilation du cœur sans types DOM/Node, **37 tests dont 32 pour le cœur narratif**, build de production. Aucune règle ou test désactivé. Les cinq tests de fondations sont conservés.

La [CI du premier jalon 6b7d80d](https://github.com/Itoshuga/Unsent/actions/runs/46630430147) et la [CI du moteur a376a26](https://github.com/Itoshuga/Unsent/actions/runs/46632401636) sont **vertes** : jobs `checks` et `integration`, installation Linux verrouillée, audit/inventaire, Supabase local, test RLS et **20 E2E multi-navigateurs**. La clôture documentaire ne modifie aucun code applicatif.

Complément Supabase : **42 tests** passent après ajout des cinq cas de callback PKCE/token hash ; format, lint et typage strict verts. La [CI du correctif c5c10c6](https://github.com/Itoshuga/Unsent/actions/runs/46644377151) valide aussi le build, l’audit/inventaire, RLS et les **20 E2E** avec confirmation/récupération par e-mails standards sur Chromium, Firefox, WebKit et mobile WebKit. Vérification réelle hébergée réussie via `npm run hosted:check`, sans envoi de mail ; audit Supabase sans issue, configuration sans dérive, compte/profil de test restant : zéro. Types régénérés depuis le schéma distant ; aucune dépendance ajoutée ni modification d’AGENTS.md.

Mesure locale Node 24.23.0/macOS arm64, scène synthétique de 1 000 blocs, lot chaud de 100 après 800 visites, 30 échantillons : médiane 0,57 ms, p95 0,86 ms après optimisation des copies de visites. Protocole et limites dans le bilan. Pas de performance mobile physique revendiquée.

## Décisions importantes

1. Monolithe modulaire conservé, moteur pur sous `src/core` et API publique `src/core/index.ts` ; aucune extraction prématurée de package/worker.
2. Registre métier séparé de toute future contribution UI, configuration par schéma strict et résultat revérifié. Les auteurs ne peuvent exécuter aucun code arbitraire.
3. Un token principal pour plusieurs conversations ; rendu ouvert et logique narrative restent indépendants. Globales/personnages conservés, locales de scène réinitialisées à la réentrée.
4. Temps injecté et attentes sérialisées ; reçu canonique par commande ; état nouveau rendu comme proposition à persister, sans effet externe depuis le moteur.
5. Source complète en mémoire et checkpoints purs pour cette phase ; transport, hashes, journal durable, compaction et synchronisation réservés au coordinateur en phase 6. Aucun stockage de progression artificiellement annoncé.
6. Commits Conventional Commits en anglais et pushes `main` : `6b7d80d`, `a376a26`, puis clôture documentaire ; aucune réécriture ni modification de l’identité Git.

## Limites et problèmes connus

- Aucun défaut bloquant connu dans le périmètre moteur testé. Le bilan décrit les cas vérifiés ; cela ne constitue pas une garantie de toute histoire possible.
- Historique/reçus complets en mémoire ; longévité et pagination à mesurer avec le stockage. Pas encore de source transportée par scène, journal durable/rejeu post-snapshot, outbox, sync, conflit multi-appareils ou migrations de release.
- Validation statique globale des cycles/accessibilité et publication détaillée en phase 6 ; plafond persistant d’exécution déjà testé, y compris interscènes et délais nuls.
- Gestion des histoires, médias jouables, Studio, Player, communauté, modération et administration restent à développer. La simulation est un mode du cœur, sans interface ni dépôt connecté.
- Appareils physiques iOS/Android, lecteurs d’écran et budgets du parc de référence restent aux jalons prévus. L’émulation WebKit mobile ne constitue pas une certification matérielle ou WCAG.
- Licence du code original, budget/équipe, hébergement/région et politiques juridiques restent des décisions du propriétaire avant diffusion. L’inventaire verrouillé et la revue des licences n’ont pas changé.
- Supabase applicatif est désormais hébergé sur `iwuzsagrzmyxnpcsapzt` ; la stack locale sur 55320–55324 est réservée aux tests isolés. Le propriétaire a choisi de configurer le SMTP plus tard : les e-mails du fournisseur par défaut restent limités à l’équipe jusque-là. Aucune clé privilégiée, donnée personnelle ou fichier d’environnement versionné. Les réglages de l’appareil restent distincts de la progression.

## Prochaine phase, non démarrée

Après validation de phase 2 uniquement : **phase 3 — gestion des histoires**, avec brouillons réels, chapitres/scènes, personnages/conversations/variables, ressources privées et permissions. Voir [ROADMAP.md](ROADMAP.md). Aucun début de Studio ou Player avant les phases correspondantes.
