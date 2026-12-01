# Architecture du moteur narratif

Statut : spécification de préproduction. Aucun moteur n’est implémenté. Le cœur calcule une transition déterministe ; le coordinateur s’occupe de la durabilité et des effets externes.

## État et commandes

L’état sérialisable porte `stateVersion`, `runId`, `releaseId`, compatibilité moteur, révision, dernière séquence, statut, curseur/token, compteurs de visites, variables par portée, choix, état du hasard, attentes et files d’échéances, fins et continuation éventuelle. Les projections de conversations, notifications, contacts, médias débloqués et smartphone font partie de la sauvegarde cohérente ; elles peuvent être paginées séparément du petit état de contrôle.

Statuts : `ready`, `running`, `waiting`, `paused`, `awaiting-content`, `completed`, `error`. `paused` conserve le statut précédent et la raison ; une erreur conserve l’adresse fautive et la dernière révision durable. Aucun message « fin » n’est substitué à une erreur.

Entrées : démarrer, avancer un budget borné, répondre à un choix, reprendre une échéance, soumettre une action autorisée, mettre en pause/reprendre. Chaque commande porte `commandId`, `runId`, révision attendue et observation d’horloge. Les commandes de test (variables temporaires, départ scène/bloc) sont disponibles uniquement dans une session marquée `simulation`.

Le cœur expose conceptuellement :

```text
initialize(content, runIdentity, seed, initialClock) -> Transition
decide(state, command, contentIndex, registry) -> Transition | Rejection
reduce(state, orderedEvents) -> nextState
validate(content, registry) -> Diagnostics
restore(snapshot, committedEvents, content) -> State | CompatibilityError
```

Une transition contient événements, nouvel état, nouveaux travaux en attente et demande de contenu si nécessaire. L’état rendu est une proposition tant que la transaction locale n’est pas terminée. Une commande rejetée ne change pas la progression.

## Un pas d’exécution

1. Vérifier version, statut, révision attendue, autorisation de la commande et éventuel doublon déjà traité.
2. Résoudre le bloc à partir de la release fixée. Si une scène manque localement, demander son chargement et conserver le curseur avant exécution ; pas d’appel réseau depuis le moteur.
3. Valider configuration et références, puis appeler l’exécuteur du registre ou son point de reprise.
4. Valider les événements proposés ; attribuer IDs/séquences ; appliquer le reducer en mémoire à une copie cohérente.
5. Résoudre le port, la cible de transition, l’attente ou la fin ; gérer les portées de variables.
6. Rendre une transition au coordinateur, qui persiste événements, contrôle, projections modifiées et outbox dans une seule transaction. Il publie ensuite l’état confirmé à l’UI.

Les étapes s’arrêtent entre deux événements narratifs significatifs ou sur une attente. Une chaîne de conditions sans effet peut être calculée dans un lot borné. Aucun affichage confirmé d’un message avant son écriture locale. Les sons et animations sont des effets de présentation après commit ; leur panne ne réexécute pas le bloc.

## Ordre et idempotence

Une partie possède une séquence d’événements strictement croissante ; l’ordre d’un message est cette séquence, jamais la seule heure du téléphone. Une exécution de bloc reçoit un ID dérivé de la partie, du token, de l’adresse et du compteur de visite. Un événement ajoute son ordinal local à cet ID. Le rejeu d’une commande identique retrouve la même transition ; une nouvelle visite légitime reçoit un nouvel ID.

`commandId`, `executionId` et `eventId` ne sont pas interchangeables : ils permettent de reconnaître respectivement une action redemandée, une visite et un effet. La contrainte de séquence et les index uniques sont détaillés dans [DATABASE.md](DATABASE.md). Une réponse de choix répétée est ignorée comme doublon ou renvoie le résultat initial ; une autre réponse sur un choix consommé est rejetée.

Les projections sont réduites depuis les événements validés, sans déclencher à nouveau des effets externes. À la restauration, aucun son ni notification système ancien n’est rejoué. Les notifications internes non lues restent présentes. Le fonctionnement « exactement une fois » est obtenu par transactions et déduplication sur chaque frontière, sans le présumer du réseau.

## Temps, suspension et reprise

Le moteur reçoit le temps en entrée ; les commandes retenues conservent les observations utilisées. Une attente `elapsed` porte une échéance absolue UTC en millisecondes et se rattrape après fermeture. Une attente `active` porte le temps actif restant ; elle ne s’écoule que lorsque la session est active, pas en onglet caché. Pause et changement de vitesse sont enregistrés pour permettre le rejeu.

L’adaptateur arme un timer uniquement pour réveiller la plus proche échéance ; le timer n’est pas l’autorité. À l’ouverture, reprise d’onglet ou changement d’horloge : relire l’état durable, calculer les échéances dues, les ordonner par `(dueAt, creationSequence, waitId)` et les consommer une fois par commande persistée. Si l’horloge recule, ne pas réexécuter le passé ; si elle avance fortement, avertir ou plafonner le rattrapage par lots, sans perdre les attentes.

Le premier périmètre emploie des délais courts et aucun avantage monétaire fondé sur l’heure du client. L’état sauvé comprend le temps virtuel et les paramètres de rythme ; aucune partie ne dépend du maintien d’un `setTimeout` après fermeture. La simulation injecte une horloge contrôlée et peut consommer immédiatement les délais ; elle utilise le même scheduler.

## Conversations et téléphone

Le contrôle initial a un token principal. Celui-ci peut émettre dans n’importe quelle conversation autorisée, indépendamment de l’écran ouvert, puis suspendre sur une attente. Le modèle garde `tokenId` dans les visites et attentes pour une extension ultérieure, sans créer de concurrence narrative inutile au premier moteur.

L’état de chaque conversation garde participants et variations narratives, messages ordonnés, curseur de lecture et archivage. Les messages sont persistés par ID, pas concaténés à chaque restauration. Des projections indexées donnent dernier message et non-lus ; afficher une conversation ne rejoue pas le scénario.

Navigation du téléphone, contact consulté, média vu et notification lue sont des actions sémantiques validées. Elles persistent avec la même frontière transactionnelle ; elles ne débloquent un bloc que si celui-ci attend explicitement cette action. Le choix du thème UI et la réduction des animations appartiennent aux préférences, sauf effet scénaristique configuré par l’auteur.

## Conditions, hasard et protections

Les conditions évaluent l’arbre typé décrit dans [STORY_FORMAT.md](STORY_FORMAT.md), avec profondeur et longueur bornées. Pas d’`eval`, expressions JavaScript ou coercition de type. Les mutations passent par des événements ; une transition interchapitre conserve toutes les données globales et de personnage.

Le hasard futur utilise un PRNG à algorithme/version fixés, seed et état stockés ; chaque tirage est un événement. Ni `Math.random()` ni une fonction non sérialisable dans l’état. Le choix de l’algorithme sera validé lors du premier bloc aléatoire ; il ne prétend pas être cryptographique.

Budgets proposés : 100 blocs automatiques par lot et plafond de 10 000 transitions sans attente/action significative. Dépasser le premier rend la main au coordinateur ; dépasser le second produit `execution.loop_budget_exceeded`, sans déclarer la scène terminée. Réinitialiser ce plafond sur une véritable action/attente consommée, pas sur le simple passage à une autre scène. Tester aussi les cycles entre scènes.

## Sauvegarde, restauration et erreurs

Une sauvegarde est liée à une release immuable et à une version d’état. Reprise : vérifier les hashes/versions, prendre le snapshot vérifié le plus récent, rejouer seulement le journal commité postérieur, contrôler continuité de séquence et empreinte attendue, restaurer curseur/attentes avant de continuer. Une transaction interrompue n’est jamais partiellement rejouée.

Un snapshot incohérent peut être reconstruit à partir du précédent et du journal ; un événement manquant ou une release incompatible produit une erreur récupérable et préserve les données originales. Pas de remise à zéro automatique. La politique de changement de release est décrite dans [PUBLICATION.md](PUBLICATION.md).

La simulation utilise le même pipeline avec un espace local `simulation:<sessionId>` et aucun droit de synchronisation vers les parties réelles. Un départ au milieu d’un chapitre exige les valeurs de test et préconditions déclarées ; ne pas prétendre avoir exécuté les scènes antérieures. L’inspecteur lit la trace moteur et peut surligner le bloc courant.
