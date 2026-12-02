# Moteur narratif — contrat de phase 2

Statut : implémenté et testé sans navigateur. L’entrée publique est `src/core/index.ts`. Le coordinateur local et le Player privé sont intégrés en phase 5 ; synchronisation et releases publiées restent à la phase 6. Voir [bilan de recette](PHASE_2_REVIEW.md).

## Frontières et API

Le moteur importe uniquement ses contrats TypeScript et Zod. Ni React, Next, React Flow, DOM, API Node, IndexedDB, réseau, timer, `Date` ni `Math.random`. `tsconfig.core.json` compile le code de production avec la seule bibliothèque ES2022 et sans types ambiants ; ESLint protège les imports et les sources de temps/aléatoire.

```text
prepareContent(document, releaseId, registry) -> Result<NarrativeContent>
initialize(content, options) -> Result<NarrativeState>
decide(state, command, content) -> accepted | duplicate | rejected
restoreState(checkpointJSON, content) -> Result<NarrativeState>
```

`prepareContent` valide et copie le document d’auteur complet, fige les données et indexe les références. Les configurations/connexions exécutables sont compilées à la première demande de chaque scène et mises en cache. Le cache ne modifie aucun résultat narratif. Cette source est **en mémoire** : elle ne télécharge pas encore un manifeste et ses scènes séparées. L’adaptateur de transport et la vérification des hashes de publication restent à développer en phase 6. Le Studio devra toujours n’afficher que la scène utile.

`initialize` reçoit `runId`, `mode` (`play` ou `simulation`), seed entière non nulle et observation d’horloge. Le premier état est `running`, avant toute exécution. `startAt` est permis uniquement en simulation et initialise les valeurs par défaut ; il ne prétend pas avoir joué les scènes précédentes. Aucun second moteur pour l’aperçu.

`decide` reçoit exclusivement un état issu d’`initialize`, de `restoreState` ou d’une décision acceptée. Une entrée JSON externe doit passer par `restoreState`. Les états, contextes de blocs, configurations et résultats exposés sont figés ; un bloc ne peut pas les modifier.

## Commandes et résultats

Chaque commande porte `commandId`, `runId`, `expectedRevision` et `clock: {wallTimeMs, activeTimeMs}`. Types actuellement acceptés :

| Type | Champs propres | Effet |
| --- | --- | --- |
| `advance` | `maxSteps` de 1 à 100, défaut 100 | Exécuter un lot borné |
| `choose` | `waitId`, `optionId` | Consommer le choix attendu et ajouter la réponse du joueur |
| `wake` | `waitId` | Consommer un délai arrivé à échéance |
| `pause` | Aucun | Conserver le statut actif précédent |
| `resume` | Aucun | Reprendre ce statut et ajuster une attente active |

Une décision `accepted` contient `state` et `events` ordonnés. C’est une **proposition**, à confirmer par le coordinateur Player dans une transaction locale avant affichage durable, son ou notification système. Un rejet contient des codes de diagnostic et ne modifie rien. Un doublon exact retourne l’état courant et aucun événement.

La représentation canonique de la commande validée est conservée dans un reçu. Le même ID avec le même contenu est reconnu même après restauration, avant le contrôle de révision ; le même ID avec un contenu différent est rejeté. Une autre commande sur un choix consommé ou une ancienne révision est également rejetée. Cette représentation est une clé de comparaison, pas une preuve cryptographique.

## État et événements

L’état JSON v1 est lié à `engineVersion: 1.0.0`, `storyId`, `releaseId`, `draftRevision` et `runId`. Il contient statut, révision, dernière séquence, curseur qualifié chapitre/scène/bloc, visites, budget automatique, variables actives, conversations/messages, choix consommés, attente, pause, fins, continuation, erreur, état de hasard et reçus des commandes.

Statuts : `running`, `waiting`, `paused`, `awaiting-content`, `completed`, `error`. Une continuation n’est pas une fin. Une erreur conserve son code et l’adresse concernée ; elle ne termine pas fictivement l’histoire.

Une enveloppe d’événement contient `eventVersion: 1`, ID, partie, release, séquence, commande, exécution éventuelle et `payload`. Catalogue actuel :

- Contrôle : `clock.updated`, `block.visited`, `position.changed`, `wait.opened`, `wait.closed`, `run.paused`, `run.resumed`, `story.ended`, `chapter.awaiting`, `execution.failed`, `command.completed`.
- Effets de blocs : `message.added`, `variable.changed`, `choice.selected`, `random.drawn`.

L’ID de visite est `runId:main:chapterId/sceneId/blockId:visit`. L’ID d’événement est `runId:commandId:ordinal`. L’ID d’attente ajoute à l’exécution la séquence de création. La séquence globale ordonne les messages, indépendamment de l’heure de présentation. Une nouvelle visite d’un bloc peut donc produire un nouveau message légitime.

Un reducer interne applique les événements proposés. Il n’est pas exposé pour accepter aveuglément un journal externe. Le lot utilise une copie privée des compteurs de visites, figée au retour : pas de copie de toute cette table à chaque bloc. Le contexte présenté aux exécuteurs reste immuable. Les projections de messages sont matérialisées en mémoire ; cela ne prescrit pas de réécrire leur historique en base à chaque message.

## Exécution et protections

Le registre résout `(type, version)` ; aucun branchement central sur tous les types de blocs. L’exécuteur retourne des effets et une directive de contrôle : port, saut, attente, fin ou continuation. Le moteur valide forme des résultats, port/cible, participants, valeur/portée de variable et tirage avant de rendre le lot.

Une chaîne sans effet s’exécute jusqu’au budget du lot. Un effet significatif, une attente, une transition de scène ou une fin rend la main. Le token principal peut ajouter un message dans toute conversation définie, indépendamment de celle affichée ; aucun parallélisme implicite n’est introduit.

Défaut : au plus 100 blocs par commande et 10 000 visites sans action/attente significative. L’hôte peut abaisser `automaticStepLimit`, jamais dépasser 10 000. Ce plafond traverse les commandes, scènes et chapitres. Seul un choix consommé ou un délai positif consommé le réinitialise ; un délai nul ne contourne pas la protection. Une boucle mène à `execution.loop_budget_exceeded`.

Une exception ou un résultat de bloc invalide annule **tout le lot proposé**, y compris les effets déjà calculés. Le moteur propose seulement horloge, diagnostic d’échec et reçu de commande à partir de la révision précédente. Les détails d’une exception interne ne sont pas publiés. Cette atomicité en mémoire ne remplace pas une transaction IndexedDB.

## Variables, conditions et hasard

Booléens, entiers sûrs, décimaux finis, textes et énumérations ; références globales, personnage et scène. Comparaisons structurées, `all/any/not`, pas de coercition, `eval` ou callback fourni par un auteur. Limites : 16 niveaux et 100 termes. Une référence à une variable d’une autre scène est refusée.

Une sortie de scène libère ses variables ; une réentrée les réinitialise. Variables globales/personnages, messages et choix persistent entre chapitres. Les définitions initiales restent séparées de l’état de partie.

`drawRandom` fournit `xorshift32-v1` ; l’état non nul et le résultat sont vérifiés par `random.drawn`, liés à la version moteur. Un test de module mainteneur prouve la reproductibilité après restauration. Aucun bloc aléatoire n’est proposé aux auteurs à ce stade. Ce PRNG n’a aucun usage de sécurité ou financier.

## Temps, fermeture et pause

Le moteur reçoit l’horloge et n’arme aucun timer. `elapsed` utilise une échéance absolue en `wallTimeMs`, conservée après fermeture ; `active` utilise l’échéance dans le compteur cumulé `activeTimeMs`. Ce compteur fourni par l’hôte doit repartir de sa valeur sauvegardée et n’avancer que pendant l’activité de jeu. Un compteur actif qui recule est rejeté ; une horloge murale qui recule est plafonnée à la dernière observation.

Pendant une pause explicite, un délai `elapsed` continue à s’écouler. Au `resume`, l’échéance active est décalée de l’accroissement du compteur pendant la pause, s’il y en a eu. Un `wake` prématuré, du mauvais type, sur une autre attente ou pendant une pause est rejeté. Un réveil consommé ne réexécute pas le bloc initial : le registre appelle `resume`.

Le coordinateur Player de phase 5 observe visibilité/fermeture, conserve ce compteur et réveille la prochaine attente à partir de l’état local confirmé. Aucun gain monétaire ne doit dépendre de l’heure déclarée par le client. Vitesse de présentation, audio optionnel et navigation du téléphone sont intégrés au Player privé de phase 5.

## Checkpoints et suite de la persistance

`restoreState` valide les données JSON, la version, l’identité du contenu, les références, les portées/valeurs, les statuts, l’attente, les visites, l’ordre/unicité des messages et la chaîne des reçus. Une incompatibilité produit un résultat d’erreur sans modifier l’entrée. Aucun effacement ni migration silencieuse. Les scénarios restaurent chaque checkpoint puis continuent avec exactement la même trace.

Il s’agit de la restauration **pure d’un checkpoint complet v1**. Le moteur ne lit ni disque ni réseau. Il ne garantit pas l’authenticité d’un JSON malveillant qui conserverait des références cohérentes. Hashes de releases, stockage atomique, snapshots périodiques, journal commité avec contrôle de continuité, rejeu d’un suffixe, outbox, conflits et migrations entre versions sont le travail du coordinateur en phase 6. Aucune ancienne version réelle n’existe encore à migrer ; les versions inconnues sont refusées.

Les reçus et projections restent complets en mémoire. Leur pagination/rétention et les limites d’import devront être mesurées avant de longues parties publiques ; aucun reçu n’est supprimé silencieusement pour gagner de la mémoire. L’état `simulation` utilise un espace de stockage distinct de la lecture privée depuis la phase 5.

## Extension de phase 5

Le message image produit le même `message.added` avec `attachment: {kind:"image",assetId,altText}` optionnel. Le registre, le contrôle d’effets et la restauration valident la référence. Le nouveau type `message.image` v1 reste dans son module ; les données texte anciennes ne changent pas.

`simulation.variable` reçoit `reference` et `value`, en plus de l’enveloppe de commande. Il est refusé hors simulation en pause, valide portée/type et émet `variable.changed` avec reçu. Aucun accès direct aux objets figés, ni modification du brouillon. Une commande dont l’empreinte canonique dépasse 4 096 caractères est rejetée avant effet, conformément à la limite du reçu restaurable ; le formulaire de test borne aussi les grandes valeurs.

Le coordinateur `domains/player/application` confirme chaque décision dans IndexedDB avant présentation et garde la source avec sa session. Horloge active, suspension et vitesse sont des ports de l’hôte, jamais des timers ajoutés au moteur. L’aperçu et le Player utilisent exactement cette chaîne. Voir [ADR 0008](decisions/0008-private-player-and-isolated-simulation.md).
