# Développement local

La phase 1 fournit les fondations web et des comptes locaux réels ; la phase 2 ajoute le moteur narratif pur. Lire [AGENTS.md](../AGENTS.md), puis [PROGRESS.md](PROGRESS.md) avant de travailler. Les écrans de gestion des histoires, le Studio, le Player et la publication restent dans leurs phases futures.

## Prérequis et démarrage

Node **24.23.0**, npm **11.21.3**, Docker opérationnel. `.nvmrc`, `engines` et le lockfile fixent le socle ; aucun paquet global Supabase n’est requis.

```sh
nvm install
nvm use
npm ci
npm run db:start
npm run local:env
npm run dev
```

Ouvrir [l’application locale](http://localhost:3000/fr). Next écoute sur la boucle locale uniquement. Les comptes sont créés dans Supabase local, jamais dans un service distant. Les e-mails de test restent dans [Mailpit local](http://127.0.0.1:55324), sans envoi à de vraies boîtes. [Supabase Studio local](http://127.0.0.1:55323) permet d’inspecter la base.

Ports dédiés au projet : API 55321, PostgreSQL 55322, shadow database 55320, Studio 55323, Mailpit 55324. Ils évitent l’autre stack locale observée pendant la phase 1. Les interfaces Supabase constituent un environnement de développement ; ne pas exposer ces ports publiquement.

`local:env` extrait seulement l’URL et une clé publique locale, écrit `.env.local` avec permissions restreintes et refuse d’écraser un fichier existant. Après revue, `npm run local:env -- --replace` permet sa régénération explicite. Les fichiers `.env*`, clés, données Docker et sorties de tests sont ignorés par Git. Ne jamais copier la sortie brute de `supabase status` dans un commit ou un ticket : elle contient aussi des secrets locaux.

## Parcours disponibles

- `/fr` et `/en` : accueil et navigation traduite.
- `/{locale}/sign-up` : compte avec confirmation d’adresse.
- `/{locale}/sign-in` : connexion par e-mail/mot de passe.
- `/{locale}/forgot-password` et `reset-password` : récupération par lien à usage unique ; une session vérifiée est requise pour modifier le mot de passe.
- `/{locale}/account` : profil privé, nom d’affichage modifiable, déconnexion.
- `/{locale}/preferences` : thème et réduction des animations, enregistrés dans IndexedDB sur cet appareil.

Pour confirmer un compte ou réinitialiser son mot de passe, ouvrir l’e-mail correspondant dans Mailpit. Les liens vérifient un `token_hash` auprès d’Auth ; leur destination est calculée côté serveur et ne provient pas d’une URL fournie par le client. Les modèles d’e-mail et URLs de retour autorisées sont versionnés dans `supabase/`.

Sans configuration Supabase, l’accueil et les préférences restent utilisables ; les formulaires de compte annoncent leur indisponibilité. Une configuration partielle est refusée. Le navigateur ne reçoit aucune clé privilégiée. Les accès au compte et chaque mutation de profil vérifient l’utilisateur côté serveur puis passent par RLS.

## Qualité et tests

```sh
npm run check
npm run db:test
npx playwright install chromium firefox webkit
npm run test:e2e -- --workers=2
npm run licenses
```

`check` = format, lint sans avertissement, typage strict, tests Vitest et build de production. `db:test` utilise deux comptes synthétiques, vérifie les refus d’accès via l’API réelle puis supprime les comptes créés. Les tests refusent de viser une API hors de la stack locale sur 55321.

Pour le moteur seul, sans Docker, navigateur ou variables d’environnement :

```sh
npm run typecheck:core
npm test -- src/core
npm test -- src/core/engine/performance.test.ts --reporter=verbose --silent=false
```

Le dernier test mesure 30 lots de 100 blocs sur une scène synthétique de 1 000 blocs, après compilation et 800 visites ; il vérifie la borne algorithmique et imprime médiane/p95. Il ne fait pas échouer la CI sur un seuil chronométrique dépendant de la machine. Le [contrat moteur](NARRATIVE_ENGINE.md) précise l’horloge active cumulative et la distinction entre checkpoint pur et stockage durable. Les fixtures de `src/core/testing` sont réservées aux tests, jamais affichées comme contenu produit.

Les E2E démarrent un serveur de production si aucun serveur n’écoute sur 3000 ; lancer le build avec `.env.local` prêt auparavant. Ne pas reconstruire `.next` pendant qu’un serveur de production l’utilise. Les tests couvrent trois moteurs de navigateur et une émulation iPhone ; cela ne remplace pas une recette sur appareils physiques. Les scénarios de stockage vérifient restauration, transaction annulée, conflit entre onglets et indisponibilité d’IndexedDB.

La CI [Quality](../.github/workflows/quality.yml) exécute deux jobs sans secret distant : contrôles/audit/inventaire, puis Supabase local/RLS/build/E2E. Les actions sont fixées à leurs commits officiels. Les traces d’échec conservées trois jours ne doivent contenir que les comptes synthétiques de cette stack.

## Base de données et migrations

Seule la table `profiles` existe dans le domaine applicatif : profil privé, créé par trigger Auth, lecture du propriétaire et mise à jour de la seule colonne `display_name`. Pas de droit d’insertion/suppression direct ni de profil public en phase 1. Les types TypeScript proviennent du schéma PostgreSQL local ; régénération après migration :

```sh
npx supabase gen types --local --schema public > src/infrastructure/supabase/database.types.ts
npm run format
npm run typecheck
```

Le flag `--local` est déprécié par la CLI 3 verrouillée mais conserve ici une cible explicite ; ne jamais remplacer cette commande par une génération liée à un projet distant sans vérifier son contexte. `npm run db:reset` détruit et reconstruit uniquement la base **locale du projet** : ne l’utiliser qu’après sauvegarde des données locales à conserver. Les migrations distantes destructrices restent soumises aux règles d’AGENTS.md.

`npm run db:stop` arrête la stack du projet. Les options de seed, Realtime, Storage, Edge Functions et analytics restent désactivées tant que leur phase ne les requiert pas. Les limites d’e-mail locales servent aux tests et ne constituent pas une configuration de production validée.

## Frontières et Git

Les modèles/ports métier sont purs et protégés par les restrictions d’import ESLint. Les actions d’identité et de profil sont séparées ; les adaptateurs Supabase et IndexedDB résident dans `infrastructure`. Le moteur et son registre métier sont dans `core`, avec vérification TypeScript indépendante de Next. Ne pas ajouter de dossiers vides pour les domaines futurs. React Flow et les dépendances d’animation ne sont pas installés.

Les préférences du navigateur sont des réglages de l’appareil, sans données narratives ni association automatique à un compte. Le cookie de thème sert seulement au rendu initial ; la valeur durable est dans IndexedDB. La progression et sa synchronisation restent à développer en phase 6, selon les contrats prévus.

À la demande du propriétaire : commits Conventional Commits en anglais et pushes réguliers directement sur `main`, branche par défaut. Respecter l’identité Git configurée ; ne pas forcer le push ou réécrire l’historique. Une phase suivante nécessite toujours sa validation distincte.
