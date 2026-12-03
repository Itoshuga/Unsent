# Unsent — nom de travail

Plateforme de création et de découverte d’histoires interactives vécues dans un smartphone fictif. Le nom commercial reste à déterminer.

**État : phase 7 — Communauté, livrée pour validation en recette fermée.** Brouillons, chapitres/scènes, personnages/conversations/variables et images privées utilisent le backend Supabase hébergé. Accueil FR/EN avec le logo fourni, une introduction vidéo et des actions adaptées à la session. Le moteur TypeScript reste indépendant du navigateur ; le Studio offre canvas et rédaction séquentielle sur les mêmes données ; le Player privé et la simulation commune sont implémentés ; publication versionnée et synchronisation des parties sont implémentées ; le catalogue, les profils de créateurs, les favoris/notes et la bibliothèque communautaire sont intégrés, réservés aux comptes autorisés. La CI du code communautaire est verte ; les preuves et limites sont détaillées dans le bilan. La phase 8 n’est pas commencée.

La vision officielle est définie par [AGENTS.md](AGENTS.md), à lire intégralement avant toute intervention. Aucun changement de ses exigences n’est inclus dans cette mission.

## Lecture du dossier

Le [dossier de préproduction](docs/PREPRODUCTION.md) rassemble les conclusions, les 17 livrables de la première mission et les décisions à valider. L’[audit initial](docs/AUDIT.md) décrit le dépôt avant intervention ; le [suivi du projet](docs/PROGRESS.md) précise l’état actuel et le point d’arrêt. La [roadmap](docs/ROADMAP.md) définit les critères et le périmètre des phases suivantes.

Le socle utilise Node 24.23.0 et npm 11.21.3. À la demande du propriétaire, le développement utilise désormais [Supabase en ligne — Unsent](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt). Après `npm ci` et connexion CLI : `npm run supabase:link`, `npm run hosted:env`, puis `npm run dev`. La commande d’environnement refuse d’écraser un fichier existant sans `--replace`. Docker et Supabase local ne sont plus utilisés, y compris pour les tests ; le traitement des images requiert maintenant une clé strictement serveur : `npm run hosted:env -- --replace --with-media-secret`. Elle reste dans `.env.local` ignoré, jamais dans le navigateur.

Le [guide de développement](docs/DEVELOPMENT.md) décrit les environnements, les commandes et les précautions sur les données. Le [compte rendu de phase 1](docs/PHASE_1_REVIEW.md) conserve les preuves historiques locales. `npm run check` vérifie format, lint, typage, tests unitaires et build ; les intégrations et E2E utilisent le même Supabase hébergé avec leurs propres fixtures UUID, révoquées puis nettoyées. `npm run hosted:check` vérifie explicitement le backend en ligne avec des comptes synthétiques supprimés après contrôle.

**E-mails :** le projet conserve le fournisseur standard Supabase, qui limite les destinataires à l’équipe. Un [SMTP personnalisé](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt/auth/smtp) reste nécessaire pour les inscriptions et récupérations d’utilisateurs extérieurs. Le callback accepte maintenant les liens PKCE standards ; aucun forfait payant ni SMTP tiers n’a été souscrit. Cette liaison ne déploie pas le frontend.

Le [bilan de phase 2](docs/PHASE_2_REVIEW.md) présente les preuves et limites du moteur. Son [contrat public](docs/NARRATIVE_ENGINE.md) part de `src/core/index.ts`. Pour travailler uniquement sur le cœur, `npm test -- src/core` et `npm run typecheck:core` ne nécessitent ni Docker ni configuration Supabase. La lecture privée du propre brouillon est accessible depuis le projet ; aucun catalogue public n’est exposé.

## Travail dans le dépôt

À la demande explicite du propriétaire, les commits sont effectués et poussés progressivement sur `main`, branche par défaut du dépôt. Conventional Commits avec messages en anglais, sous l’identité Git configurée. Aucun force push. La documentation technique est rédigée en français ; les identifiants techniques sont en anglais.

Le [bilan de phase 3](docs/PHASE_3_REVIEW.md) détaille les fonctions, les preuves et les limites. Après connexion, ouvrir **Mes histoires** pour retrouver ses brouillons sous forme de cartes, rechercher un titre ou trier la page. **Nouvelle histoire** ouvre un formulaire court avec des options de départ repliées ; il prépare un chapitre et une scène vides. **Ouvrir le Studio** permet de rédiger les blocs de chaque scène. La [refonte de la bibliothèque](docs/LIBRARY_REVIEW.md) décrit ce parcours. La [refonte de l’espace projet](docs/WORKSPACE_REVIEW.md) simplifie ses six onglets, les variables, les imports directs avec compression et la suppression depuis les paramètres. Aucune inscription supplémentaire n’est proposée aux membres déjà connectés.

Le backend est désormais exclusivement hébergé ; `npm run test:hosted` exécute ses contrôles sans Docker. Connexion et retours d’e-mail conservent l’origine utilisée : `http://localhost:3000` ou `http://127.0.0.1:3000`. Les autres origines se configurent explicitement. Détails et limite SMTP : [ADR 0006](docs/decisions/0006-hosted-only-backend-and-request-origins.md).

Le [bilan de phase 4](docs/PHASE_4_REVIEW.md) présente le Studio responsive : huit blocs éditables, connexions, historique commun, rédaction rapide, autosauvegarde hébergée et reprise locale explicite. Les conditions se construisent par formulaires ; aucun code n’est demandé à l’auteur. Le Player et la simulation de phase 5 sont décrits dans leur bilan.

Dans le Studio, **Canvas** permet de placer et de relier les blocs. **Séquence** permet de rédiger un message après l’autre sur téléphone. On peut créer la conversation et choisir l’expéditeur directement dans un message. **Propriétés** permet de retrouver et de modifier n’importe quel bloc de la scène. Les trois emplacements d’édition et les gestes sont détaillés dans le [guide du Studio](docs/STUDIO_REVIEW.md).

Le [bilan de phase 5](docs/PHASE_5_REVIEW.md) présente le téléphone, les choix, les images privées, les réglages et la reprise sur cet appareil. Depuis un projet : **Tester dans le Player**. Dans le Studio, **Tester** ouvre le choix du point de départ. Le backend reste Supabase en ligne ; IndexedDB conserve uniquement les copies et sessions locales prévues par l’architecture. La phase 6 ajoute la publication et la reprise interappareils pour les parties publiées.

Le [bilan de la refonte de l’accueil](docs/HOME_REVIEW.md) présente la vidéo de fond en boucle avec texte et overlay immédiats, le sélecteur FR/EN et le bouton cyclique clair/sombre/système de l’en-tête. Les actions restent adaptées à la session. Cette finition précède la phase 6.

Le [bilan de phase 6](docs/PHASE_6_REVIEW.md) décrit la publication de chapitres depuis **Mes histoires → projet → Publication**, la reprise dans **Mes parties**, les conflits entre appareils et l’export/import de sauvegardes. Les versions sont figées ; une mise à jour compatible se fait explicitement, en conservant la partie d’origine. La lecture par lien exige un compte connecté. La phase 7 ajoute un catalogue distinct, réservé aux comptes autorisés à la recette.

Le [guide communautaire](docs/COMMUNITY.md) explique **Découvrir → Mon profil et mes publications**, la présentation volontaire d’une version publiée et **Ma bibliothèque**. Le [bilan de phase 7](docs/PHASE_7_REVIEW.md) rassemble preuves, captures et limites. Le catalogue peut être vide tant qu’aucun auteur autorisé n’a présenté d’histoire ; aucune démonstration artificielle n’est conservée. L’ouverture publique attend la phase 10.
