# Développement local

La phase 1 fournit les fondations web et des comptes locaux réels ; la phase 2 ajoute le moteur narratif pur. Lire [AGENTS.md](../AGENTS.md), puis [PROGRESS.md](PROGRESS.md) avant de travailler. Les écrans de gestion des histoires, le Studio, le Player et la publication restent dans leurs phases futures.

## Prérequis et démarrage habituel — Supabase en ligne

Node **24.23.0**, npm **11.21.3**, compte CLI ayant accès au projet **Unsent** `iwuzsagrzmyxnpcsapzt`. La demande du propriétaire remplace le développement exclusivement local des phases précédentes. Docker n’est pas requis pour lancer l’application avec ce backend.

```sh
nvm install
nvm use
npm ci
npx supabase login
npm run supabase:link
npm run hosted:env
npm run dev
```

Ouvrir [l’application locale](http://localhost:3000/fr). Next écoute sur la boucle locale ; Auth et PostgreSQL sont hébergés sur [le projet Supabase](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt). Cette liaison ne déploie pas le frontend et ne crée aucun nouveau projet ni abonnement. Les futurs domaines utiliseront ce même backend aux phases prévues ; aucune table de récit ni chaîne média n’est créée à l’avance.

`hosted:env` récupère une clé **publishable**, sans révéler ni écrire une clé privilégiée, et configure `.env.local` ignoré par Git avec permissions `0600`. Il conserve les autres variables et `APP_URL` existantes. Sur un fichier existant, le script refuse d’écraser sans revue : utiliser `npm run hosted:env -- --replace` pour une bascule explicite. Redémarrer Next après changement de cible ; le serveur de développement peut recharger automatiquement le fichier. `.env.local` prévaut sur un ancien `.env` local. Aucun compte de la base Docker n’est transféré automatiquement vers la base distante.

Le bloc `remotes.hosted` de `supabase/config.jsonc` cible cette référence et conserve les limites distantes distinctes des paramètres de test locaux. La liaison CLI seule ne configure pas Next : `.env.local` est également nécessaire. Ne jamais copier une sortie brute de `supabase status` ou `projects api-keys --reveal` dans un commit ou un ticket.

## E-mails et URL de retour

Le projet utilise actuellement les **e-mails standards Supabase**, compatibles avec son offre gratuite et son fournisseur par défaut. La plateforme a refusé la personnalisation des modèles (`entitlement_required`) ; aucun changement de forfait n’a été effectué. Les modèles HTML originaux du dépôt restent disponibles pour un futur SMTP, mais ne sont pas activés actuellement.

**Sans SMTP personnalisé, seuls les membres de l’équipe Supabase peuvent recevoir les e-mails**, avec les quotas du fournisseur par défaut. La connexion d’un compte confirmé fonctionne, mais l’inscription et la récupération d’un utilisateur extérieur restent conditionnées au [réglage SMTP](https://supabase.com/dashboard/project/iwuzsagrzmyxnpcsapzt/auth/smtp). La vérification hébergée décrite ci-dessous ne prétend pas avoir testé leur délivrabilité. Source : [limitations officielles SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

Les liens standards passent d’abord par `/auth/v1/verify` de Supabase, puis reviennent sur `/{locale}/auth/confirm?code=...`. L’échange PKCE nécessite **le même navigateur/profil que la demande initiale**, qui possède le cookie vérificateur ; ne pas effacer ces cookies avant de suivre le lien. La destination est limitée à deux chemins internes fixes : compte et nouveau mot de passe. Les URL externes sont ignorées ; le code n’est échangé qu’une fois. Les anciens liens `token_hash` restent pris en charge pour les futurs modèles personnalisés.

Le proxy ne rafraîchit pas une ancienne session sur le callback : le SDK efface aussi les vérificateurs PKCE lorsqu’il nettoie une session invalide. Le callback vérifie donc d’abord son code, puis la page de compte contrôle l’identité normalement. Le rafraîchissement et le nettoyage restent actifs sur les autres routes. Ce défaut a été reproduit avec le vrai SDK, sans mock du client Auth.

La confirmation d’adresse et la connexion automatique sont deux étapes. Si Supabase a confirmé l’adresse mais que le code ne peut plus être échangé (contexte perdu ou code consommé/expiré), le retour propose une **connexion par mot de passe**, sans prétendre que le lien d’e-mail a échoué et sans ouvrir de session. Supabase doit encore valider le mot de passe et l’état confirmé du compte. Ne pas supprimer/recréer le compte pour ce seul motif. En récupération, un contexte indisponible renvoie au formulaire de nouvelle demande ; il ne donne jamais accès au changement de mot de passe sans session vérifiée. Le message « lien invalide/expiré » reste réservé aux autres rejets du callback.

URL actuellement autorisées : callbacks FR/EN sur `localhost:3000` et `127.0.0.1:3000`. `APP_URL` reste `http://localhost:3000`. Avant tout hébergement frontend, définir son origine HTTPS dans l’environnement, `auth.site_url` et les callbacks exacts du bloc hosted, prévisualiser puis appliquer les changements. Ne pas ajouter de wildcard générale. Sources : [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [configuration distante versionnée](https://supabase.com/docs/guides/local-development/config-as-code).

## Parcours disponibles

- `/fr` et `/en` : accueil et navigation traduite.
- `/{locale}/sign-up` : compte avec confirmation d’adresse.
- `/{locale}/sign-in` : connexion par e-mail/mot de passe.
- `/{locale}/forgot-password` et `reset-password` : récupération par lien à usage unique ; une session vérifiée est requise pour modifier le mot de passe.
- `/{locale}/account` : profil privé, nom d’affichage modifiable, déconnexion.
- `/{locale}/preferences` : thème et réduction des animations, enregistrés dans IndexedDB sur cet appareil.

Pour confirmer un compte ou récupérer son mot de passe sur le backend hébergé, ouvrir l’e-mail dans la boîte réelle autorisée, dans le navigateur qui a initié la demande. Mailpit concerne exclusivement la stack de test locale.

Sans configuration Supabase, l’accueil et les préférences restent utilisables ; les formulaires de compte annoncent leur indisponibilité. Une configuration partielle est refusée. Le navigateur ne reçoit aucune clé privilégiée. Les accès au compte et chaque mutation de profil vérifient l’utilisateur côté serveur puis passent par RLS.

## Qualité et tests

```sh
npm run check
npm run db:test
npx playwright install chromium firefox webkit
npm run test:e2e -- --workers=2
npm run licenses
```

La CI conserve une stack locale isolée et ne reçoit aucune clé du projet hébergé. Les tests RLS/E2E qui créent des comptes restent refusés hors de `127.0.0.1:55321`. Pour les exécuter sur le poste, utiliser un checkout distinct, afin de conserver l’application de travail reliée au backend hébergé :

```sh
npm run db:start
npm run local:env
npm run db:test
npm run build
npm run test:e2e -- --workers=2
```

`local:env` refuse un `.env.local` existant ; `--replace` basculerait volontairement ce checkout vers Docker. Ne pas l’utiliser sur l’application de travail par inadvertance. `db:start`/`db:stop`/`db:reset` restent **locaux** ; ports 55320–55324, Mailpit sur 55324. Ne pas les remplacer par des resets distants.

Vérification manuelle distincte du backend hébergé et de l’application locale ouverte :

```sh
npx playwright install chromium
npm run hosted:check
```

Cette commande explicite récupère une clé secrète CLI **en mémoire uniquement**, crée deux comptes synthétiques sans envoyer d’e-mail, teste connexion/RLS/profil et le parcours Chromium, révoque leurs sessions puis supprime uniquement ces comptes et leurs profils. Elle n’est appelée ni par `check` ni par la CI. Elle ne modifie aucun compte existant et ne prouve pas l’envoi SMTP.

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

Seule la table applicative `profiles` est déployée : profil privé, créé par trigger Auth, lecture du propriétaire et mise à jour de la seule colonne `display_name`. Migration `20261201000100_identity_foundation.sql`, également conservée pour reconstruire les tests locaux. La génération des types sur le schéma hébergé ne diffère que par les métadonnées PostgREST.

```sh
npm run db:remote:plan
npx supabase migration list --remote=iwuzsagrzmyxnpcsapzt
npx supabase config diff --remote=iwuzsagrzmyxnpcsapzt
npx supabase gen types --remote=iwuzsagrzmyxnpcsapzt --schema public > src/infrastructure/supabase/database.types.ts
npm run format
npm run typecheck
```

Pour une migration autorisée, après lecture du SQL et du plan : `npx supabase db push --remote=iwuzsagrzmyxnpcsapzt --skip-vault --yes`. Pour les paramètres autorisés, après revue du diff : `npx supabase config push --remote=iwuzsagrzmyxnpcsapzt --yes`. Les flags CLI v3 sont explicites ; aucun déploiement distant automatique dans la CI. Pas de seed, rôle, secret Vault ou modification destructive ajouté implicitement. Une destruction de données distante exige une autorisation distincte.

Après migration, vérifier requêtes réelles, droits intercomptes et `npx supabase db advisors --remote=iwuzsagrzmyxnpcsapzt --type security`. La commande de configuration signale que `auth.rate_limit.email_sent` est un paramètre local non géré à distance ; elle ne relève pas le quota du fournisseur hébergé. Le bucket Storage privé `story-images` est ajouté en phase 3 ; Realtime et Edge Functions restent désactivés côté application.

## Frontières et Git

Les modèles/ports métier sont purs et protégés par les restrictions d’import ESLint. Les actions d’identité et de profil sont séparées ; les adaptateurs Supabase et IndexedDB résident dans `infrastructure`. Le moteur et son registre métier sont dans `core`, avec vérification TypeScript indépendante de Next. Ne pas ajouter de dossiers vides pour les domaines futurs. React Flow et les dépendances d’animation ne sont pas installés.

Les préférences du navigateur sont des réglages de l’appareil, sans données narratives ni association automatique à un compte. Le cookie de thème sert seulement au rendu initial ; la valeur durable est dans IndexedDB. La progression et sa synchronisation restent à développer en phase 6, selon les contrats prévus.

À la demande du propriétaire : commits Conventional Commits en anglais et pushes réguliers directement sur `main`, branche par défaut. Respecter l’identité Git configurée ; ne pas forcer le push ou réécrire l’historique. Une phase suivante nécessite toujours sa validation distincte.

## Traitement privé des images (phase 3)

Le client utilisateur et ses politiques RLS restent utilisés pour tous les brouillons. Le traitement d’images et son nettoyage utilisent un client serveur dédié dans `media-admin.ts`, qui exige `SUPABASE_SECRET_KEY`. Configurer ce secret uniquement sur le serveur, sans préfixe NEXT_PUBLIC. Pour le projet hébergé autorisé : `npm run hosted:env -- --replace --with-media-secret` récupère explicitement cette clé par la CLI et la conserve uniquement dans `.env.local` ignoré, permissions `0600`. Sans cette option, `hosted:env` reste limité à la clé publique. La commande ne journalise pas les valeurs. `local:env` ajoute la clé du serveur de tests local, sans secret hébergé.

La route d’import vérifie origine, utilisateur, propriétaire et schéma, borne le flux HTTP puis décode le fichier. Les RPC privilégiées ne sont exécutables que par service_role et revérifient l’acteur/propriétaire fourni par ce serveur authentifié. Aucune écriture directe du navigateur dans le bucket traité. Les fichiers sont immuables ; les chemins sont générés par SQL. Le téléchargement passe par une route authentifiée, avec cache privé sans stockage et sans optimiseur public Next.

Pour préserver un serveur de développement déjà lancé, une copie de recette peut utiliser `APP_URL=http://localhost:3001` et `PLAYWRIGHT_BASE_URL=http://localhost:3001`. Les parcours compte par e-mail conservent leurs callbacks locaux port 3000 ; les nouveaux parcours histoires utilisent des comptes locaux confirmés synthétiques. `assertLocalApplication()` empêche les tests de connexion E2E d’utiliser un fichier d’environnement hébergé.
