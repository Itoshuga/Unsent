# Développement — Supabase hébergé uniquement

Cible unique : [Unsent](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt), API `https://iwuzsagrzmyxnpcsapzt.supabase.co`. Docker, Supabase local et Mailpit ne sont plus requis, même pour les tests. Voir [ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md). Les comptes réels et leurs histoires ne sont jamais des fixtures de test.

## Installation et environnement

Node 24.23.0, npm 11.21.3 : `npm ci`. Après connexion à la CLI Supabase :

```sh
npm run supabase:link
npm run hosted:env -- --with-media-secret
npm run dev
```

Sur un `.env.local` existant, ajouter `--replace` après revue. Le fichier est ignoré et possède les permissions 0600. Aucun secret dans Git, une commande shell ou une capture. `.env.example` décrit les noms requis :

- `NEXT_PUBLIC_SUPABASE_URL` : URL du projet désigné ; les autres backends sont refusés.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publique du même projet.
- `SUPABASE_SECRET_KEY` : strictement serveur pour les images, la publication, la progression distante et les projections communautaires ; jamais NEXT_PUBLIC.
- `APP_URL=http://localhost:3000` : origine canonique du frontend.
- `APP_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000` : origines précises autorisées.

L’ancien `.env` ne contient plus de backend local. Le script hosted:env conserve les variables sans rapport et n’affiche pas les clés. Redémarrer Next après modification de la configuration. Les clés utilisateur ne peuvent pas remplacer la clé serveur pour l’import d’images ; les brouillons continuent à utiliser le JWT utilisateur et RLS.

## Adresses du navigateur

Ouvrir au choix `localhost:3000` ou `127.0.0.1:3000`. Les liens de retour restent sur l’hôte qui a initié le parcours ; aucun changement d’hôte imposé vers APP_URL. Les sessions restent indépendantes entre les deux noms. Le navigateur doit ouvrir un lien PKCE standard depuis le même hôte, navigateur et profil que la demande.

Un futur domaine se déclare comme origine HTTPS exacte dans APP_URL/APP_ALLOWED_ORIGINS. Ajouter ses callbacks FR/EN exacts dans la liste Supabase, revoir `supabase config diff`, appliquer le changement autorisé puis redémarrer Next. Ne pas utiliser de joker global. Pour l’instant, seuls les deux hôtes loopback ont été demandés et autorisés sur le projet.

Les endpoints Auth et images vérifient l’origine et bornent leurs corps HTTP. Le proxy et les sessions partagent le résolveur d’origine ; une origine ou des headers de forwarding inconnus sont rejetés. Les cookies sont HttpOnly, SameSite=Lax et Secure sur HTTPS.

## Vérifications

```sh
npm run check
npm run db:test
npm run test:hosted
```

`check` ne contacte pas Supabase : format, lint, typage strict, cœur sans DOM/Node, tests unitaires et gardes offline, build. `db:test` exécute les cinq fichiers API/Storage contre le projet hébergé, soit six cas avec la communauté. `test:hosted` ajoute les parcours Playwright. Le runner lit l’environnement en mémoire et ne réécrit pas `.env.local`.

Avec un serveur de développement existant, utiliser sa même configuration hébergée. Pour une copie de recette sur un autre port : `npm run test:hosted -- --base-url http://localhost:3001`. La copie doit être construite/lancée avec APP_URL/APP_ALLOWED_ORIGINS correspondant à ce port. Une URL frontend loopback n’implique jamais un backend Supabase local.

Pour limiter un contrôle : `npm run test:e2e -- -- tests/e2e/account.spec.ts --project=chromium`. Le script transmis doit rester dans un environnement de confiance : ces tests reçoivent une clé administrateur côté Node, jamais côté navigateur.

Les tests créent et nettoient uniquement leurs propres UUID synthétiques. Le nettoyage révoque les sessions connues et contrôle email/marqueur avant suppression. Une panne de nettoyage échoue explicitement ; conserver les UUID/run signalés pour investigation, sans supprimer les comptes d’un autre run ni des utilisateurs. Aucune commande db reset n’existe dans les scripts du dépôt.

## E-mails et limites connues

Le SMTP reste reporté par le propriétaire. Le fournisseur standard limite les destinataires à l’équipe ; l’envoi à un nouvel utilisateur extérieur n’est pas garanti. Les E2E hébergés utilisent des jetons réels générés par admin.generateLink pour leurs comptes, puis le vrai callback et le vrai backend. Aucun e-mail n’est envoyé ; la délivrabilité SMTP et le parcours PKCE complet depuis l’e-mail restent une recette distincte après configuration SMTP. Les tests unitaires conservent les régressions PKCE et destinations interdites.

Ne pas augmenter les quotas Auth pour faire passer les tests. Le runner utilise un worker sans retry automatique ; attendre si Supabase répond429. Les contrôles ne demandent jamais le mot de passe d’un utilisateur réel et ne désactivent pas les confirmations.

## Migrations et configuration

Les onze migrations profils/brouillons/images/Studio, publication/progression et communauté sont appliquées. Vérifier avant une évolution :

```sh
npm run db:remote:plan
npx supabase config diff --remote=iwuzsagrzmyxnpcsapzt
```

Après revue et dans le périmètre autorisé : `npx supabase db push --remote=iwuzsagrzmyxnpcsapzt --skip-vault --yes`. Les paramètres autorisés passent par `npx supabase config push --remote=iwuzsagrzmyxnpcsapzt --yes`. Aucun reset, seed, rôle ou secret Vault implicite. Ne jamais modifier destructivement la base distante sans autorisation explicite. Après changement : requête réelle et audit `npx supabase db advisors --remote=iwuzsagrzmyxnpcsapzt --type security`.

## CI

Quality exécute les contrôles offline sur main et PR. Le job hébergé ne reçoit les clés que sur main, jamais pour du code de PR. Configurés dans GitHub : variable `SUPABASE_TEST_PUBLISHABLE_KEY`, secret Actions chiffré `SUPABASE_TEST_SECRET_KEY`. Aucun accès Docker ni PAT Supabase de gestion. Les migrations restent une action CLI explicite.

La concurrence n’annule pas une exécution active afin de laisser finir son nettoyage. Un timeout/arrêt brutal peut laisser ses seules fixtures, à reprendre manuellement. Les traces d’échec peuvent contenir des sessions synthétiques révoquées ; conservation trois jours, aucun identifiant réel utilisé.

## Studio

Depuis un projet, ouvrir le Studio de sa scène. L’inspecteur applique une configuration validée ; le rédacteur ajoute un message ou un lot par ligne. La sauvegarde en ligne suit automatiquement les commandes appliquées. Les saisies non appliquées sont signalées et peuvent être incluses dans l’export de scène.

Les gardes, tests de commandes/file d’envoi et typage restent offline dans `npm run check`. Les assertions de persistance du Studio font partie de `npm run db:test`. Le parcours `tests/e2e/stories.spec.ts` couvre aussi les deux vues, reprise, conflit/export et navigation projet/Studio : `npm run test:e2e -- -- tests/e2e/stories.spec.ts --project=chromium`.

Un build de recette isolé peut utiliser un port temporaire différent du serveur utilisateur. Ne pas ajouter ce port aux origines permanentes ni aux retours e-mail du projet ; les tests ne nécessitent aucun envoi SMTP. Garder les secrets de cette copie hors Git et les effacer après la recette.

## Communauté fermée

Le [guide communautaire](COMMUNITY.md) décrit admission, profils volontaires, présentation de release, recherche, bibliothèque et données. L’accès exige une inscription explicite dans `community_members` en plus de la connexion. Les fixtures de tests s’autorisent uniquement sous leurs UUID synthétiques ; aucune migration n’inscrit les comptes réels. Le partage par lien de phase 6 reste distinct de l’accès au catalogue.

La recette locale de phase 7 utilise une copie Git et le port 3400. Les captures responsive s’activent avec `UNSENT_VISUAL_REVIEW=1` sur le parcours communautaire existant ; cela ne supprime aucune assertion fonctionnelle. Chromium, Firefox et WebKit mobile sont vérifiés localement ; WebKit desktop complète la matrice en CI Linux. Les quatre profils partagent un worker hébergé pour respecter les quotas et terminer le nettoyage.

## Player et simulation

Depuis un projet : **Présentation → Tester dans le Player**. Dans le Studio : **Simulation**, dans la barre inférieure. Lancer une copie depuis début/chapitre/scène/bloc ; attendre l’enregistrement des blocs appliqués. La lecture privée et la simulation utilisent le même téléphone et le même moteur, avec des clés locales distinctes.

La reprise garde la source avec sa session, jamais le dernier brouillon à sa place. Un conflit d’onglets suspend la session ; une panne de stockage se réessaie sans montrer le message proposé comme reçu. Les stores IndexedDB de contrôle, source et messages sont séparés. Aucune migration PostgreSQL nouvelle dans cette phase. Le parcours auteur E2E inclut désormais Player, choix, panne/reprise, préférences, conflit et simulation ; les fixtures restent hébergées, sans e-mail ni Docker.
