# Unsent — nom de travail

Plateforme de création et de découverte d’histoires interactives vécues dans un smartphone fictif. Le nom commercial reste à déterminer.

**État : phase 1, fondations réalisées et vérifiées, en attente de validation.** La préproduction a été validée. Le moteur narratif, le Studio et le Player ne sont pas encore développés.

La vision officielle est définie par [AGENTS.md](AGENTS.md), à lire intégralement avant toute intervention. Aucun changement de ses exigences n’est inclus dans cette mission.

## Lecture du dossier

Le [dossier de préproduction](docs/PREPRODUCTION.md) rassemble les conclusions, les 17 livrables de la première mission et les décisions à valider. L’[audit initial](docs/AUDIT.md) décrit le dépôt avant intervention ; le [suivi du projet](docs/PROGRESS.md) précise l’état actuel et le point d’arrêt. La [roadmap](docs/ROADMAP.md) définit les critères et le périmètre des phases suivantes.

Le socle utilise Node 24.23.0, npm 11.21.3 et Docker pour Supabase local. Utiliser `nvm install` puis `nvm use`, `npm ci`, `npm run db:start`, `npm run local:env` et `npm run dev`. Les services du projet utilisent les ports 55320 à 55324 pour ne pas interférer avec une autre stack locale.

Le [guide de développement](docs/DEVELOPMENT.md) décrit les commandes, les services locaux et les précautions sur les données. Le [compte rendu de phase 1](docs/PHASE_1_REVIEW.md) détaille les réalisations, tests et limites. `npm run check` vérifie format, lint, typage, tests unitaires et build ; `npm run db:test` et `npm run test:e2e` vérifient les intégrations réelles. Aucun service distant n’est nécessaire.

## Travail dans le dépôt

À la demande explicite du propriétaire, les commits sont effectués et poussés progressivement sur `main`, branche par défaut du dépôt. Conventional Commits avec messages en anglais, sous l’identité Git configurée. Aucun force push. La documentation technique est rédigée en français ; les identifiants techniques sont en anglais.
