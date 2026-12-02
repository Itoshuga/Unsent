# Bilan de phase 6 — Persistance et publication

Date : 2 décembre 2026. Phase autorisée par le propriétaire après le Player. Le Studio était modifié par un autre agent : le travail a été réalisé dans une copie Git isolée, puis ses commits ont été intégrés sans modifier ni remplacer les fichiers du domaine Studio. **La phase 7 n’est pas commencée.**

## Parcours disponibles

Depuis **Mes histoires → projet → Publication**, choisir les chapitres, l’accès et vérifier la révision. La classification d’âge, le synopsis, les entrées, références, configurations et connexions sont contrôlés. Les scènes sélectionnées sont toutes vérifiées, y compris celles qu’un aperçu privé n’aurait pas parcourues. Les applications activées du téléphone doivent aussi permettre les blocs des chapitres futurs sélectionnés. Un chapitre encore en écriture peut rester exclu. Les erreurs bloquent la publication ; les avertissements sont conservés dans le rapport. Cette validation ne juge pas la qualité littéraire.

**Publier cette version** crée un manifeste immuable avec identifiant, numéro, révision, hash SHA-256, chapitres et table de continuation. Les publications précédentes restent consultables. Le même identifiant de demande rejoué renvoie la même version ; une demande différente sous cet identifiant est refusée. Le commit vérifie encore la révision sous verrou : un changement concurrent du brouillon ne peut pas être publié par erreur.

Deux accès initiaux : privé pour l’auteur, ou par lien pour des membres connectés. Le lien de release donne accès au récit publié et à ses médias, jamais au brouillon. Une mise en privé rétablit l’accès auteur uniquement. Un retrait ordinaire interdit de nouvelles parties aux lecteurs et laisse les parties existantes continuer ; un blocage mainteneur interdit l’accès distant. Aucun catalogue public, inscription anonyme ou interface de modération n’est introduit.

Le bouton **Mes parties** de l’en-tête ouvre les parties synchronisées et les copies locales du compte. Chaque partie conserve son propre identifiant et sa release, même si une nouvelle version existe. Une nouvelle partie ne remplace jamais l’ancienne. La page affiche la présence locale/distante sans révéler des branches secrètes. Cet écran est un accès aux sauvegardes ; favoris, profils et découverte appartiennent à la communauté de phase 7.

## Progression durable et synchronisation

IndexedDB `unsent-player` passe de version 1 à 2 sans remise à zéro. Les stores précédents sont conservés ; `outbox`, `sync` et `archives` s’ajoutent. Une transaction compare la version locale puis écrit contrôle, nouveaux messages, événements et lot d’outbox. Le Player attend sa complétion avant affichage ou son. Un échec conserve la proposition exacte pour réessai. Les simulations et tests privés ne produisent aucun lot de partie publiée.

Les messages historiques et le contenu figé ne sont pas réécrits à chaque message. Le serveur stocke un petit contrôle, les nouveaux messages, le journal des lots et des checkpoints de contrôle tous les cinquante lots ou aux fins/attentes de chapitre. Le journal et les messages sont conservés sans compactage automatique. Le numéro de tête réseau est distinct de la version IndexedDB et de la révision moteur.

Chaque lot porte un UUID stable, la tête attendue et son contenu. Une transaction serveur compare la tête, ajoute le lot et avance le contrôle. Le hash de requête protège le réemploi incohérent du même UUID. Après réponse positive, une transaction locale enregistre l’acquittement et retire ce lot. Une réponse perdue provoque un renvoi identique, sans duplication des messages. Web Locks évite deux envois locaux concurrents quand disponible ; les comparaisons transactionnelles restent la garantie.

Les changements narratifs et du téléphone sont mis en file immédiatement, avec une tentative réseau à l’ouverture puis au plus tard au prochain passage du worker d’une seconde. Les observations d’horloge restent enregistrées localement toutes les deux secondes et sont échantillonnées pour le réseau au plus une fois toutes les dix secondes lorsqu’elles constituent le seul changement. Cela évite de produire plus de requêtes qu’un réseau lent ne peut en acquitter. Un arrêt brutal peut perdre le dernier intervalle d’observation non envoyé, jamais un message ou choix déjà confirmé. Les délais réels gardent leurs échéances absolues.

La reprise réseau utilise un backoff exponentiel de 1 à 30 secondes avec jitter, réinitialisé à la reconnexion/focus. Les états visibles distinguent enregistrement local, synchronisation, acquittement, hors connexion, authentification nécessaire et conflit. L’indication « Synchronisé » correspond à la séquence narrative et au téléphone effectivement acquittés, et disparaît immédiatement après un nouveau choix local non acquitté. Aucune déconnexion ne transfère les données d’un compte vers un autre : identité serveur et namespace propriétaire sont vérifiés.

## Conflits et récupération

Deux appareils peuvent avancer hors connexion à partir de la même tête. Le premier accepté conserve sa branche distante ; le second reçoit un conflit et garde tous ses choix locaux. Le joueur peut :

- **Conserver sa progression dans une autre partie** : nouveau run avec provenance vers l’ancien, identités des messages/attentes/reçus recalculées et état moteur validé ; le texte narratif et l’aléatoire ne changent pas.
- **Reprendre la progression distante** : confirmation, archivage local de la copie divergente, installation atomique du checkpoint distant et rechargement. Une modification locale concurrente fait échouer le remplacement plutôt que perdre une saisie.

L’export versionné contient release, contrôle, téléphone et messages, sans cookie, jeton ou clé. L’import valide le fichier contre sa release, puis crée une partie distincte ; il ne remplace aucune partie existante. Les archives locales restent exportables depuis Mes parties. Les parties non synchronisées sont conservées lors de la déconnexion pour ce compte ; les anciennes copies de test et les parties déjà acquittées peuvent être nettoyées comme auparavant.

## Publication progressive

L’auteur peut publier un sous-ensemble de chapitres puis ajouter la suite. Les anciens graphes et définitions doivent rester identiques ; aucun raccord par titre ou index n’est inventé. Un bloc `chapter.wait` conserve son `continuationId`. La prochaine release lui associe une entrée dans une nouvelle scène via un manifeste séparé.

Après synchronisation de la partie en attente, le lecteur voit **Continuer avec les nouveaux chapitres** uniquement si l’extension est additive et le raccord défini. Il confirme l’opération. Une nouvelle partie conserve la progression, les variables globales, messages, décisions et aléatoire ; l’ancienne partie demeure intacte. Le serveur revérifie l’identité, la compatibilité des releases et le point de continuation. Le checkpoint initial de la nouvelle partie et le lien parent enregistrent la provenance ; le moteur n’ajoute pas de commande de migration couplée au serveur.

Une modification des chapitres ou définitions historiques est considérée cassante. Elle ne migre pas une partie existante : celle-ci garde sa version, et le lecteur peut choisir de commencer une nouvelle partie. Aucune transformation risquée n’est appliquée silencieusement.

## Médias et sécurité

Les personnages, conversations, variables globales et toutes les images prêtes sont des ressources partagées du récit et font partie du manifeste, même si certains chapitres sont exclus. Le formulaire de publication annonce ce périmètre avant l’action. Les scènes des chapitres exclus restent dans le brouillon. Une image prête encore inutilisée est donc également épinglée ; la sélection individuelle des médias ne fait pas partie de cette version.

Les images traitées de phase 3 sont déjà immuables. La publication les verrouille, revérifie leur état et les épingle dans `release_assets` dans la même transaction que le manifeste. Aucun transfert Storage externe n’est nécessaire à la bascule. Un trigger et les clés étrangères empêchent leur passage en suppression pendant qu’une release les utilise. Les brouillons et le bucket restent privés ; un endpoint de release authentifié vérifie l’accès puis transmet les octets, sans URL publique durable. Images de message et avatars utilisent cet accès dans le Player publié.

Six tables nouvelles ont RLS et des grants explicites : releases, références d’images, parties, messages, lots et checkpoints. Les lecteurs ne voient que leur progression et les releases autorisées. Les fonctions de commit sont `security invoker`, révoquées pour `public`, `anon`, `authenticated`, et réservées au serveur. Les vérifications utilisateur/origine et la validation métier précèdent l’appel privilégié. Le rôle serveur ne reçoit pas de nouvelle lecture générale de `auth.users` ; les clés étrangères et vérifications de propriété maintiennent les invariants SQL.

Trois migrations additives sont appliquées au seul projet hébergé `iwuzsagrzmyxnpcsapzt` : `20261202125009`, `20261202130327`, `20261202130535`. Les types TypeScript proviennent du schéma effectivement appliqué. Aucun changement de dépendance, forfait, SMTP, quota de service ou configuration d’origine permanente.

## Recette et limites

La copie de production utilise le port **3200** pour laisser intacts les serveurs 3000 du propriétaire et 3100 du Studio. Ce port n’est configuré que dans le processus de recette et n’est ajouté à aucune redirection Supabase. L’[ADR 0010](decisions/0010-published-releases-and-cloud-progress.md) documente les décisions.

Les contrôles locaux passent : format, lint sans avertissement, typages stricts application/cœur, **157 tests unitaires**, trois gardes et build de production. Les huit nouveaux cas métier couvrent sélection complète des scènes, métadonnées obligatoires, blocs inachevés, application Messages requise dans les chapitres futurs, ajout compatible, restauration/doublons, identité des forks et continuation avec conservation de l’ancien état. Les **quatre suites API/Storage** passent, dont immutabilité, accès croisés, réemploi des identifiants, CAS concurrent, retrait et confidentialité.

Le parcours navigateur exerce de vraies publications, le média privé épinglé, une panne IndexedDB avant confirmation, une réponse perdue après commit serveur, la reprise entre profils isolés, deux choix hors connexion, les deux résolutions de conflit, l’export/import et l’ajout de chapitre. **Les 12 parcours locaux ciblés publication/projet/import passent sur Chromium, Firefox et Safari mobile**, après intégration du Studio `b2ed9de` dans `6e3592f`.

La recette d’import attend la fin de l’enregistrement distant jusqu’à quinze secondes. L’entrée dans le Studio suit le vrai lien « Chapitres et scènes » ; elle ne remplace plus artificiellement le document alors que des préchargements RSC sont en vol. Les traces situent ces messages pendant une navigation avec préchargements en cours ; le comportement est compatible avec [l’annulation rapportée côté Playwright](https://github.com/microsoft/playwright/issues/42823). Aucune erreur navigateur n’est filtrée et aucune règle de sécurité n’est assouplie. Le glisser-déposer desktop ne s’exécute pas dans le profil tactile ; le parcours mobile vérifie l’ajout au toucher. La [CI du code intégré `6e3592f`](https://github.com/Itoshuga/Unsent/actions/runs/46901267121) est **verte**, contrôles et intégration compris. Le dernier ajustement de libellés de publication et de documentation repasse les contrôles locaux sans changement des contrats ni des parcours.

Le dernier build inspecte **34 bundles JavaScript client, sans aucune clé serveur configurée détectée** ; somme gzip toutes routes : **458,2 Kio**, hors HTML et données. Cette somme ne représente pas le téléchargement initial d’une seule page. Le manifeste client du Player publié, avec bootstrap du framework, réunit 12 chunks et 204 Kio gzip, sous le budget proposé de 250 Kio. La copie d’environnement de recette est supprimée et son serveur arrêté ; le fichier utilisateur reste ignoré et protégé en mode 600. Le plan Supabase distant est à jour, sans migration restante. Le contrôle SQL après la CI confirme **19 tables publiques, toutes sous RLS**, et **zéro compte synthétique de publication/reprise restant** ; les fixtures indépendantes de l’agent Studio ne sont pas supprimées. L’accueil et la connexion du serveur utilisateur répondent HTTP 200 sur localhost et 127.0.0.1.

La liste de parties distante présente les cent plus récentes ; cette borne est signalée lorsqu’atteinte. L’ouverture d’une release cherche sa propre dernière partie indépendamment des autres récits. La pagination complète de la bibliothèque reste à la phase 7.

Le serveur revalide actuellement chaque nouveau checkpoint à partir de ses messages déjà enregistrés ; les lots rejoués utilisent directement leur reçu. Les écritures et le transport client restent incrémentaux, mais le coût de lecture/validation serveur augmente avec la longueur de la partie. Une validation incrémentale et la mesure de charge devront être étudiées pendant la phase de stabilisation ; aucun résultat de charge à grande échelle n’est revendiqué.

Les limites explicites restent : démarrage entièrement hors connexion depuis une URL froide différé à la PWA ; simulations et aperçus privés restent locaux ; import/API bornés à 8 Mio, manifeste à 16 Mio et contrôle distant à 4 Mio ; lecture de restauration bornée à 100 000 messages ; pas de compactage, purge automatique ni certification anti-triche. Le code valide la cohérence des sauvegardes, sans tirer de récompenses financières ou de classement de confiance des données envoyées par le navigateur. Les budgets de performances sur appareils physiques et la politique d’exploitation commerciale restent aux phases prévues.

## Captures de recette

- [Publication sur ordinateur](reviews/phase-6/publication-desktop.png)
- [Conflit de sauvegardes sur mobile](reviews/phase-6/conflict-mobile.png)
- [Parties enregistrées sur mobile](reviews/phase-6/saved-games-mobile.png)

Les contrôles de sauvegarde sont intégrés au bas du téléphone : un conflit reste visible sans devoir chercher sous l’écran de jeu. Le test vérifie leur présence dans le viewport avant activation. Les dates de parties utilisent explicitement Europe/Paris pour conserver un rendu identique entre serveur et navigateur.
