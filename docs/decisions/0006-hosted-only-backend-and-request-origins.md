# ADR 0006 — Backend exclusivement hébergé et origines de l’application

Date : 1 décembre 2026. Décision demandée par le propriétaire ; remplace le maintien d’une stack locale de test prévu dans ADR 0004/0005. Le Studio reste hors périmètre.

## Un projet Supabase pour l’application et les contrôles

Le projet existant `iwuzsagrzmyxnpcsapzt` est la seule cible backend. Il possède déjà les trois migrations profils, brouillons et images ; aucune migration de données ou réinitialisation n’est nécessaire. Les ports Docker, SMTP local/Mailpit, scripts de démarrage/arrêt/reset et helper de tests local sont retirés. `supabase/config.jsonc` ne conserve que la configuration du projet hébergé ; son diff est vide. Le CLI reste utile pour les migrations versionnées et les contrôles distants.

L’ancien `.env` local est neutralisé ; `.env.local` ignoré contient la configuration hébergée et une clé strictement serveur. La validation publique refuse une URL Supabase locale ou celle d’un autre projet, pour empêcher une bascule silencieuse. Les préférences d’appareil IndexedDB restent un besoin métier distinct d’un backend Supabase local.

## URL d’application et authentification

Le propriétaire limite actuellement le frontend à `http://localhost:3000` et `http://127.0.0.1:3000`. Ces deux origines exactes sont reconnues ; `APP_URL` fournit l’origine canonique et `APP_ALLOWED_ORIGINS` permet de déclarer ensuite des domaines HTTPS explicites. Ni joker universel ni désactivation CSRF. Les réglages Next de développement et d’actions serveur utilisent cette même liste.

L’origine réelle validée de la requête est conservée pour les retours d’e-mail et callbacks. Le protocole réel détermine le flag Secure des cookies. Les imports d’images suivent cette même frontière. Les cookies restent propres à chaque hôte : une session localhost ne devient pas automatiquement une session127, mais la connexion doit fonctionner sur chacun. Next normalise certains noms loopback dans NextURL ; le véritable Host/forwardedHost validé est donc utilisé pour préserver127.

Le message « An unexpected response was received from the server » provient du protocole Server Actions de Next lorsqu’une réponse n’a pas le format attendu. Les soumissions invalides fraîches répondent correctement sur les deux hôtes lors du diagnostic ; aucune cause historique précise de cette réponse n’est affirmée. Les défauts d’origines fixes sont, eux, constatés dans le code.

Pour le formulaire Auth, un endpoint JSON borné traite désormais inscription, connexion et récupération/changement du mot de passe via un service applicatif commun. L’origine et le corps sont validés avant Supabase ; les cookies restent HttpOnly. Le client valide la réponse, conserve l’adresse en cas d’erreur et navigue uniquement vers une destination interne autorisée. Une réponse HTML ou une interruption réseau produit un message récupérable, sans exception Runtime non gérée. Le transport des formulaires métier ne change pas.

## Tests et CI sans Docker

Le runner `test:hosted` charge les identifiants en mémoire depuis `.env.local` ou les variables CI, exige le projet désigné et active explicitement les tests. Les fixtures utilisent exclusivement des UUID préalloués, adresses synthétiques et un marqueur d’exécution. Aucun parcours n’énumère les comptes existants ni ne supprime des données sans filtre de propriétaire connu.

Le nettoyage révoque les sessions connues, vérifie identité/marqueur, puis supprime les fichiers et lignes de ces seuls comptes. Il tente les autres nettoyages après une panne et fait échouer le contrôle si une suppression reste incomplète. Les tests de garde et de panne sont exécutables sans réseau. Les tests hébergés sont séquentiels, sans retry automatique, pour respecter les quotas existants. Un arrêt brutal du runner peut nécessiter un nettoyage manuel à partir des UUID/run indiqués ; aucun nettoyage global périodique n’est introduit.

La CI exécute format/lint/typage/unitaires/build sur les PR sans secret. Les intégrations hébergées sont réservées aux pushes main et déclenchements manuels depuis main. Une variable publique et un secret GitHub Actions chiffré configurent ce job ; aucun jeton de gestion CLI ni secret n’est versionné. Le changement de workflow n’applique jamais automatiquement une migration distante.

## Limite des e-mails

Le propriétaire a reporté le SMTP. Les tests de confirmation et récupération utilisent de véritables jetons à usage unique générés par l’API administrateur pour leurs propres comptes, sans envoi d’e-mail. Ils vérifient le backend hébergé et ses sessions, pas la délivrabilité SMTP ni le parcours complet d’inscription par formulaire/e-mail PKCE. Les régressions PKCE du callback restent vérifiées unitairement. Aucune confirmation d’adresse, protection ou limite Auth n’est désactivée pour contourner cette limite.

## Validation de livraison

Les trois suites API/Storage réelles passent sur le projet désigné. Chromium vérifie connexion, confirmation/récupération par jetons réels, profil et déconnexion sur les deux origines ; le parcours complet d’auteur et d’import d’image passe également depuis127. Supabase conserve bien les quatre URL de retour FR/EN avec leurs paramètres. Aucune migration supplémentaire ni modification de configuration distante n’était nécessaire.

La [CI du code livré](https://github.com/Itoshuga/Unsent/actions/runs/46669806348) est verte : 109 tests unitaires, 3 contrôles offline de garde/nettoyage, 3 suites d’intégration hébergées et 28 E2E sur quatre profils navigateur. Compte de fixture restant après nettoyage : zéro. Aucun secret serveur dans les 18 bundles JavaScript client inspectés. Les anciens cas Mailpit et leurs nombres restent des preuves historiques ; aucun test de délivrabilité SMTP n’est annoncé.
