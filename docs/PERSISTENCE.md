# Sauvegarde locale et synchronisation

Statut : persistance et synchronisation des parties publiées implémentées en phase 6 ; [bilan et limites](PHASE_6_REVIEW.md). Les paragraphes ci-dessous décrivent la cible générale ; la tranche actuelle utilise des lots par transaction, des checkpoints toutes les cinquante écritures et un échantillonnage distant des seules observations d’horloge de dix secondes. Objectif : chaque événement confirmé est durable localement, puis synchronisé par une file fiable. La fermeture d’un onglet ne doit pas constituer le mécanisme de sauvegarde.

## Stockage local et transaction d’un événement

IndexedDB avec schéma versionné et adaptateur `idb`. Les stores envisagés sont `runs` (contrôle compact), `events`, `messages`, `conversations`, `phoneState`, `snapshots`, `outbox`, `syncState`, `commandReceipts`, `drafts`, `layouts` et `contentCache`. Les clés portent le namespace, le propriétaire local et l’ID de session. Les stores sont introduits quand utiles, pas tous en phase 1.

Pour un message, choix, notification, transition ou fin :

1. Lire la dernière révision durable et calculer la transition du moteur hors transaction.
2. Ouvrir une transaction read-write des stores concernés, revérifier la révision et l’absence de `commandId` déjà commité.
3. Ajouter les événements, mettre à jour le petit état de contrôle et uniquement les projections modifiées ; écrire le reçu de commande et le lot d’outbox dans la même transaction.
4. Attendre la complétion de transaction, puis publier l’état confirmé et armer les effets de présentation.

Les transactions IndexedDB fournissent l’unité d’écriture, pas une promesse absolue de survie à une panne physique. Ne pas garder une transaction ouverte pendant un fetch, un calcul long ou une demande utilisateur. Source : [Indexed Database API](https://www.w3.org/TR/IndexedDB/).

Les états de sauvegarde visibles distinguent « Enregistré sur cet appareil », « Synchronisation en cours », « Synchronisé », « Hors connexion », « Conflit » et « Sauvegarde impossible ». Un quota atteint suspend l’avancement avant confirmation du prochain événement et conserve l’état précédent. Réessayer ou libérer des médias en cache, sans effacer les parties ni continuer silencieusement en mémoire.

## Journal, projections et checkpoints

Chaque événement contient partie/release, ID unique, séquence, type/version, commande et payload borné. Les projections de messages et non-lus sont indexées par conversation/séquence. La sauvegarde fréquente coûte proportionnellement à l’événement, pas à l’historique complet.

Checkpoint initial proposé tous les 100 événements, à une pause/transition importante ou avant migration, avec adaptation après mesure. Il contient état de contrôle, projections cohérentes ou chunks identifiés, dernière séquence et hash de contenu. Il est créé à partir d’une révision figée sans bloquer la prochaine écriture. Un checkpoint qui a pris du retard reste valide à sa séquence.

Au début, conserver le journal sans compactage automatique. Avant l’ouverture publique : mesurer sa croissance et définir un compactage après checkpoint vérifié **et** accusé de réception distant ; conserver au moins deux checkpoints récupérables et une fenêtre de journal couvrant leur reconstruction. Aucune purge sur simple dépassement de taille. Les limites de quota sont techniques et annoncées, sans mécanique payante artificielle.

## Protocole distant

Chaque lot porte `batchId`, `runId`, `releaseId`, `expectedHeadSequence`, plage de séquences et événements, hash de requête. Le serveur valide identité/propriété, tailles, versions, ordre et continuité, puis traite dans une transaction :

- Reçu du même `batchId` et même hash présent : renvoyer le résultat déjà enregistré, même si le head a avancé depuis.
- Même `batchId` mais autre hash : rejeter l’incohérence.
- Head attendu égal au head serveur : ajouter tout le lot, créer le reçu et avancer le head.
- Head différent sans reçu correspondant : renvoyer un conflit explicite avec head et checkpoint accessibles au propriétaire.

Après succès, une transaction locale marque le lot acquitté et avance le curseur de synchronisation ; ne retirer l’outbox qu’après cet enregistrement durable. Si la réponse s’est perdue, renvoyer le même lot/ID. Le serveur impose unicité d’événement et séquence, et pas une promesse de transport sans doublon.

Les petits événements sont toujours écrits localement immédiatement ; l’envoi réseau peut regrouper jusqu’à 50 événements ou 128 Kio, au maximum toutes les 2 secondes en activité, et immédiatement à un choix/une transition si possible. Ces valeurs sont des hypothèses mesurables. Backoff exponentiel borné avec jitter, reprise à l’ouverture, focus, reconnexion et réauthentification ; ne pas dépendre de Background Sync ou `beforeunload`.

Auth expirée : continuer localement si la session de jeu avait déjà le contenu autorisé, suspendre uniquement la sync et annoncer la réauthentification nécessaire. Ne jamais synchroniser des données d’un compte A après connexion à un compte B. Une partie invitée est locale et exportable ; son rattachement futur à un compte exige confirmation et contrôle de propriété, pas une appropriation automatique.

## Deux onglets et plusieurs appareils

Sur le même appareil, verrou d’écriture par partie via Web Locks lorsqu’il est disponible, plus vérification transactionnelle de révision qui reste la garantie. BroadcastChannel diffuse le changement ; un second onglet est lecteur ou propose de reprendre la main. Le verrou UI n’est jamais la seule protection.

Entre appareils, pas de fusion automatique de branches et pas de « dernière écriture gagnante ». Avant de commencer sur un second appareil connecté, télécharger le head et checkpoint courants. Si deux appareils avancent hors connexion depuis le même head, le premier lot accepté constitue la branche distante ; l’autre reçoit un conflit, **son journal local est conservé**.

Résolution proposée au premier périmètre : présenter les deux dates/appareils et leur état sans révéler de choix secrets. Permettre de reprendre la branche distante après archivage/export local, ou conserver la branche locale comme **partie distincte**. Cette dernière crée un `runId` avec parent et checkpoint initial de provenance ; elle ne force pas l’ancien head et ne remplace aucune branche. La sélection exige une action explicite du joueur. Pas de service de bail distribué requis.

La sync assure continuité et propriété des données, pas une certification anti-triche. Les événements envoyés par un navigateur sont non fiables ; ne pas en dériver récompenses financières, classements de confiance ou statistiques créateur sans validation supplémentaire.

## Brouillons et simulation

Commandes de rédaction et métadonnées : commit local, révision attendue distante et reçu idempotent. Debounce réseau court, écriture locale transactionnelle ; l’indicateur de sauvegarde distingue les deux. Les conflits d’auteur conservent les deux copies et exigent une sélection ou comparaison explicite, sans fusion aveugle des liens. Le premier périmètre n’offre pas de coédition.

Layouts ont leurs propres révisions pour qu’un déplacement ne change pas la révision narrative compilée ; une opération ajout/suppression de bloc modifie graphe et layout de façon cohérente. Les valeurs d’inspection et sessions de simulation résident dans un namespace séparé avec aucun envoi vers `runs` ou les releases.

## Limites du navigateur et récupération

Demander une persistance via l’API Storage si disponible, contrôler une estimation de quota et gérer les refus. Le stockage navigateur peut être supprimé par l’utilisateur, évincé ou indisponible : la sauvegarde locale seule ne garantit pas la récupération sur un autre appareil. Source : [Storage Standard](https://storage.spec.whatwg.org/). Ne pas afficher « synchronisé » avant accusé serveur. Proposer export/import versionné d’une sauvegarde comme outil de récupération, sans exposer de secret d’authentification.

La PWA mettra en cache seulement le shell et le contenu explicitement téléchargé. Avant la phase PWA, garantir la continuité d’une session chargée et sa reprise si le contenu est disponible ; ne pas annoncer un démarrage entièrement hors ligne depuis une URL froide. Les caches privés sont séparés par compte et purgés au retrait d’accès/déconnexion selon les écritures non synchronisées. Demander une décision avant d’effacer une progression locale non envoyée.

Migrations locales : transaction `versionchange`, fermeture des connexions obsolètes, sauvegarde/export avant transformation risquée, conservation de l’original en cas d’échec. Restaurations et conflits seront testés par interruption réelle aux frontières décrites dans [TEST_STRATEGY.md](TEST_STRATEGY.md).
