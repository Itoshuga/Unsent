# Unsent — nom de travail

Plateforme de création et de découverte d’histoires interactives vécues dans un smartphone fictif. Le nom commercial reste à déterminer.

**État : phase 3 — gestion privée des histoires livrée pour validation.** Brouillons, chapitres/scènes, personnages/conversations/variables et images privées utilisent le backend Supabase hébergé. Accueil original FR/EN avec le logo fourni et actions adaptées à la session. Le moteur TypeScript reste indépendant du navigateur ; Studio, Player et publication ne sont pas encore développés.

La vision officielle est définie par [AGENTS.md](AGENTS.md), à lire intégralement avant toute intervention. Aucun changement de ses exigences n’est inclus dans cette mission.

## Lecture du dossier

Le [dossier de préproduction](docs/PREPRODUCTION.md) rassemble les conclusions, les 17 livrables de la première mission et les décisions à valider. L’[audit initial](docs/AUDIT.md) décrit le dépôt avant intervention ; le [suivi du projet](docs/PROGRESS.md) précise l’état actuel et le point d’arrêt. La [roadmap](docs/ROADMAP.md) définit les critères et le périmètre des phases suivantes.

Le socle utilise Node 24.23.0 et npm 11.21.3. À la demande du propriétaire, le développement utilise désormais [Supabase en ligne — Unsent](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt). Après `npm ci` et connexion CLI : `npm run supabase:link`, `npm run hosted:env`, puis `npm run dev`. La commande d’environnement refuse d’écraser un fichier existant sans `--replace`. Docker et Supabase local ne sont plus utilisés, y compris pour les tests ; le traitement des images requiert maintenant une clé strictement serveur : `npm run hosted:env -- --replace --with-media-secret`. Elle reste dans `.env.local` ignoré, jamais dans le navigateur.

Le [guide de développement](docs/DEVELOPMENT.md) décrit les environnements, les commandes et les précautions sur les données. Le [compte rendu de phase 1](docs/PHASE_1_REVIEW.md) conserve les preuves historiques locales. `npm run check` vérifie format, lint, typage, tests unitaires et build ; les intégrations et E2E utilisent le même Supabase hébergé avec leurs propres fixtures UUID, révoquées puis nettoyées. `npm run hosted:check` vérifie explicitement le backend en ligne avec des comptes synthétiques supprimés après contrôle.

**E-mails :** le projet conserve le fournisseur standard Supabase, qui limite les destinataires à l’équipe. Un [SMTP personnalisé](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt/auth/smtp) reste nécessaire pour les inscriptions et récupérations d’utilisateurs extérieurs. Le callback accepte maintenant les liens PKCE standards ; aucun forfait payant ni SMTP tiers n’a été souscrit. Cette liaison ne déploie pas le frontend.

Le [bilan de phase 2](docs/PHASE_2_REVIEW.md) présente les preuves et limites du moteur. Son [contrat public](docs/NARRATIVE_ENGINE.md) part de `src/core/index.ts`. Pour travailler uniquement sur le cœur, `npm test -- src/core` et `npm run typecheck:core` ne nécessitent ni Docker ni configuration Supabase. Aucun parcours de jeu n’est encore exposé dans l’application web.

## Travail dans le dépôt

À la demande explicite du propriétaire, les commits sont effectués et poussés progressivement sur `main`, branche par défaut du dépôt. Conventional Commits avec messages en anglais, sous l’identité Git configurée. Aucun force push. La documentation technique est rédigée en français ; les identifiants techniques sont en anglais.

Le [bilan de phase 3](docs/PHASE_3_REVIEW.md) détaille les fonctions, les preuves et les limites. Après connexion, ouvrir **Mes histoires** pour créer ou retrouver ses brouillons. Le formulaire de création prépare un chapitre/scène vide ; la rédaction des blocs arrivera avec le Studio. Aucune inscription supplémentaire n’est proposée aux membres déjà connectés.

Le backend est désormais exclusivement hébergé ; `npm run test:hosted` exécute ses contrôles sans Docker. Connexion et retours d’e-mail conservent l’origine utilisée : `http://localhost:3000` ou `http://127.0.0.1:3000`. Les autres origines se configurent explicitement. Détails et limite SMTP : [ADR 0006](docs/decisions/0006-hosted-only-backend-and-request-origins.md).
