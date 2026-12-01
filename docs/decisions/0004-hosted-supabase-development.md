# ADR 0004 — Backend Supabase hébergé pour le développement

Date : 1 décembre 2026. Statut : demandé explicitement par le propriétaire et appliqué, en complément des phases 1/2. Ne valide ni ne commence la phase 3.

## Contexte et décision

Le propriétaire signale que l’authentification ne fonctionne pas dans son usage et demande que tout le projet soit lié au Supabase existant `iwuzsagrzmyxnpcsapzt`. La configuration Next utilisait encore `127.0.0.1:55321`. La base hébergée était saine mais sans table applicative ni migration, et les callbacks Auth n’étaient pas autorisés.

La CLI est liée à **Unsent** ; l’unique migration de profils est appliquée après inspection et dry-run. L’application reçoit l’URL hébergée et une clé publishable dans `.env.local` ignoré, mode `0600`. `hosted:env` permet cette configuration reproductible sans divulguer ni écrire de clé privilégiée. Les types générés correspondent au schéma distant, avec métadonnées PostgREST 17.1.

Les futurs domaines utiliseront le même projet au moment de leur implémentation. Aucune fonction future n’est créée pour donner l’impression d’une migration complète du produit. Le frontend reste exécuté localement ; aucun déploiement, nouveau projet, abonnement ou changement de région.

## Auth et e-mails

Les modèles personnalisés du socle local ont été refusés par la plateforme : `entitlement_required`, personnalisation indisponible sur ce projet gratuit avec fournisseur par défaut. La solution retenue conserve l’offre et les modèles standards, et implémente l’échange serveur des codes PKCE, en plus de la lecture historique `token_hash`. La réponse n’accepte que les destinations internes fixes, après vérification de la session.

Les callbacks FR/EN sur `localhost:3000` et `127.0.0.1:3000` sont autorisés. Minimum 12 caractères, confirmation d’adresse et rotation des sessions maintenues ; limites distantes distinctes des limites de test dans `remotes.hosted`. Aucune désactivation des confirmations pour contourner SMTP.

Un fournisseur SMTP personnalisé et un domaine d’envoi restent à choisir/configurer avant l’inscription d’utilisateurs extérieurs : le fournisseur par défaut n’envoie qu’aux membres de l’équipe, avec quotas restrictifs. Aucun e-mail réel envoyé pendant la vérification hébergée. Les parcours PKCE complets sont vérifiés en CI avec les e-mails locaux standards capturés dans Mailpit ; cela ne prouve pas une délivrabilité SMTP réelle.

Le propriétaire a explicitement répondu « Je configurerai le SMTP plus tard ». Cette configuration est donc différée selon sa décision, sans empêcher la clôture de la liaison autorisée. Les messages FR/EN précisent que les liens standards doivent être ouverts dans le navigateur qui a initié la demande.

## Alternatives et conséquences

- Garder exclusivement Docker ne répond plus au choix explicite du propriétaire. La stack locale reste utile à la CI, sans clé ni donnée distante.
- Changer le forfait ou souscrire automatiquement un SMTP engagerait des coûts et des paramètres non fournis ; aucune de ces actions n’est nécessaire à la liaison du backend.
- Désactiver les confirmations ou partager une clé privilégiée avec l’application affaiblirait les garanties Auth/RLS ; ces solutions sont écartées.

Les futurs changements de schéma seront préparés en migration, testés sur la base isolée, relus et prévisualisés avant déploiement explicite. Pas de reset distant ni de migration destructive implicite. La liaison CLI n’implique aucun push automatique ; `--remote=iwuzsagrzmyxnpcsapzt` rend la cible explicite.

## Vérification et limites

Deux comptes synthétiques sans envoi d’e-mail ont démontré : Auth mot de passe, trigger du profil, lecture/mise à jour propriétaire, refus anonyme/intercompte et de colonnes protégées ; Chromium sur l’application locale a démontré connexion, profil durable, rechargement, déconnexion et protection de route. Sessions révoquées puis seuls ces comptes supprimés ; zéro compte/profil restant au contrôle final. Audit de sécurité Supabase sans issue, configuration distante sans dérive déclarée.

La CI et les tests courants ne touchent jamais au projet hébergé. `hosted:check` est une commande manuelle explicite, liée à cette référence et au frontend local ; sa clé secrète n’existe qu’en mémoire du processus. Les prochains domaines et une ouverture publique devront conserver leurs validations propres.

Sources officielles consultées : [configuration distante](https://supabase.com/docs/guides/local-development/config-as-code), [callbacks Auth](https://supabase.com/docs/guides/auth/redirect-urls), [SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [limites et configuration SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Guide opérationnel : [DEVELOPMENT.md](../DEVELOPMENT.md).
