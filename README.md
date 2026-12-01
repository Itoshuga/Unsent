# Unsent — nom de travail

Plateforme de création et de découverte d’histoires interactives vécues dans un smartphone fictif. Le nom commercial reste à déterminer.

**État : phase 2, moteur narratif réalisé et vérifié, en attente de validation.** Le cœur TypeScript fonctionne sans navigateur : graphes, blocs, événements, variables, choix, délais et checkpoints. La gestion applicative des histoires, le Studio et le Player restent à développer.

La vision officielle est définie par [AGENTS.md](AGENTS.md), à lire intégralement avant toute intervention. Aucun changement de ses exigences n’est inclus dans cette mission.

## Lecture du dossier

Le [dossier de préproduction](docs/PREPRODUCTION.md) rassemble les conclusions, les 17 livrables de la première mission et les décisions à valider. L’[audit initial](docs/AUDIT.md) décrit le dépôt avant intervention ; le [suivi du projet](docs/PROGRESS.md) précise l’état actuel et le point d’arrêt. La [roadmap](docs/ROADMAP.md) définit les critères et le périmètre des phases suivantes.

Le socle utilise Node 24.23.0 et npm 11.21.3. À la demande du propriétaire, le développement utilise désormais [Supabase en ligne — Unsent](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt). Après `npm ci` et connexion CLI : `npm run supabase:link`, `npm run hosted:env`, puis `npm run dev`. La commande d’environnement refuse d’écraser un fichier existant sans `--replace`. Docker reste réservé aux tests isolés ; le traitement des images requiert maintenant une clé strictement serveur : `npm run hosted:env -- --replace --with-media-secret`. Elle reste dans `.env.local` ignoré, jamais dans le navigateur.

Le [guide de développement](docs/DEVELOPMENT.md) décrit les environnements, les commandes et les précautions sur les données. Le [compte rendu de phase 1](docs/PHASE_1_REVIEW.md) conserve les preuves historiques locales. `npm run check` vérifie format, lint, typage, tests unitaires et build ; la CI utilise une stack locale isolée pour `db:test` et `test:e2e`. `npm run hosted:check` vérifie explicitement le backend en ligne avec des comptes synthétiques supprimés après contrôle.

**E-mails :** le projet conserve le fournisseur standard Supabase, qui limite les destinataires à l’équipe. Un [SMTP personnalisé](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt/auth/smtp) reste nécessaire pour les inscriptions et récupérations d’utilisateurs extérieurs. Le callback accepte maintenant les liens PKCE standards ; aucun forfait payant ni SMTP tiers n’a été souscrit. Cette liaison ne déploie pas le frontend.

Le [bilan de phase 2](docs/PHASE_2_REVIEW.md) présente les preuves et limites du moteur. Son [contrat public](docs/NARRATIVE_ENGINE.md) part de `src/core/index.ts`. Pour travailler uniquement sur le cœur, `npm test -- src/core` et `npm run typecheck:core` ne nécessitent ni Docker ni configuration Supabase. Aucun parcours de jeu n’est encore exposé dans l’application web.

## Travail dans le dépôt

À la demande explicite du propriétaire, les commits sont effectués et poussés progressivement sur `main`, branche par défaut du dépôt. Conventional Commits avec messages en anglais, sous l’identité Git configurée. Aucun force push. La documentation technique est rédigée en français ; les identifiants techniques sont en anglais.
