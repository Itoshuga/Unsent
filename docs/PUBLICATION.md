# Publication, versions et extensions de chapitres

Statut : première tranche implémentée en phase 6 ; [bilan et limites](PHASE_6_REVIEW.md). Les sections ci-dessous conservent la stratégie cible. L’accès initial est privé ou par lien pour les membres connectés ; le catalogue et les grants de testeurs sont différés. Un brouillon mutable et une release publiée ne partagent aucun graphe mutable ni pointeur de ressource remplaçable.

## Cycle de publication atomique

Une demande possède un ID idempotent et vise une révision narrative précise. États de préparation : `preparing`, `ready`, `failed`. La visibilité de catalogue (`private`, `unlisted`, `listed`, `withdrawn`, `blocked`) et le statut d’accès de chaque release sont séparés du contenu immuable. « Non répertorié » ne signifie pas confidentiel : un lien connu permet l’accès ; une alpha privée exige un grant actif pour le testeur sur la release, sans droit sur le brouillon.

1. Vérifier propriétaire, permissions de publication, absence de suspension, métadonnées et classification.
2. Capturer un snapshot cohérent du brouillon à la révision demandée dans une transaction ; sauvegarder la demande. Les modifications postérieures restent un autre brouillon.
3. Valider schémas, ports, points d’entrée, transitions, variables, personnages, participants, médias et compatibilité des blocs. Produire diagnostics bloquants/avertissements localisés ; aucune promesse de validation littéraire.
4. Compiler scènes et manifeste canoniques, calculer hashes ; réserver les références de médias validés et préparer les variantes immuables. Si une copie d’objet est nécessaire, la finir en stockage privé avant toute exposition.
5. Transaction finale : revérifier acteur et état des actifs/réservations, insérer la release, ses scènes et références, marquer `ready`, puis rendre la release courante visible selon le périmètre autorisé. Le catalogue ne pointe que sur une release prête.
6. Renvoyer le même résultat pour une répétition de demande. Libérer les réservations échouées après vérification ; les objets orphelins ne sont purgés qu’après délai et absence de référence.

PostgreSQL et stockage d’objets ne forment pas une transaction distribuée. La préparation privée et la bascule finale empêchent une publication partielle ; une erreur de transfert laisse un job récupérable et aucun catalogue jouable cassé. Un traitement asynchrone dédié sera ajouté seulement si les durées mesurées le nécessitent.

## Immutabilité et ressources

Une release `ready` ne modifie plus ses scènes, définitions, variantes ou hashes. Un changement, même de texte, crée une nouvelle release. Les champs de présentation publique et visibilité sont gérés séparément pour modérer sans réécrire le passé.

Les actifs publiés sont des variantes immuables par ID et hash. Modifier l’original dans la bibliothèque produit une nouvelle variante ; l’ancienne demeure tant qu’une release accessible la référence. Suppression ordinaire bloquée par les références, remplacement explicite dans le brouillon. Une URL signée peut expirer sans invalider l’ID : l’adaptateur renouvelle l’accès autorisé.

Dépublication ordinaire : retrait du catalogue et des nouvelles parties selon politique produit, anciennes parties autorisées à continuer sur leur version. Retrait légal/modération : accès aux versions/actifs concernés peut être bloqué, même pour une partie existante ; présenter la raison disponible, conserver la progression et proposer une version de remplacement seulement si compatible. Les fichiers déjà téléchargés ne peuvent pas être révoqués à distance avec certitude.

## Versions et migrations de parties

Numéro de release éditoriale indépendant du semver de format, de la version de configuration des blocs et du schéma de sauvegarde. Chaque événement rappelle la release sous laquelle il a été émis ; un changement est un événement `release.migrated` accompagné d’un checkpoint avant/après et de sa provenance.

Par défaut une partie reste fixée à sa release. Une nouvelle publication ne la bascule pas. Une mise à jour compatible exige vérification serveur et action du joueur ; une transformation risquée nécessite prévisualisation des conséquences et consentement explicite. L’ancienne sauvegarde reste récupérable.

Deux cas :

- **Extension additive** : toutes les scènes historiques atteignables restent identiques par ID et hash ; définitions/valeurs existantes et versions des blocs inchangées ; seuls nouveaux chapitres, ressources, variables initialisables et liaisons de continuation sont ajoutés. Un point `chapter.wait` porte un `continuationId` stable ; le nouveau manifeste associe cet ID à une cible dans les nouvelles scènes. Cela permet d’ajouter la suite sans modifier le graphe déjà joué. Validation du diff et migration explicite initialisent uniquement les nouvelles définitions nécessaires.
- **Changement cassant** : suppression d’un bloc/choix, changement de portée, scène historique modifiée, média retiré ou port modifié. Maintien sur l’ancienne release par défaut ; migration écrite et testée par les mainteneurs ou nouvelle partie. Aucune correspondance par titre, position ou index de tableau.

À un chapitre sans suite disponible, statut `awaiting-content` durable ; ce n’est ni une erreur ni une fin d’histoire. La bibliothèque peut annoncer de nouveaux chapitres sans dévoiler leur nombre de branches. Le premier moteur prévoit ce statut ; l’interface de mise à jour progressive arrive en phase 6.

## Validation de sortie

Publication bloquée : entrée absente, référence invalide, type incompatible, sortie obligatoire non reliée, actif non prêt/inaccessible, version de bloc absente, cycle automatique sans issue/attente et incompatibilité moteur. Avertissements : bloc inaccessible, embranchement ambigu sur le plan éditorial, cycle conditionnel potentiellement légitime, ressource sans texte alternatif lorsque non encore obligatoire au stade brouillon. Un média sans alternative obligatoire reste bloquant pour une publication accessible.

Le rapport est lié à une révision et aux hashes validés. Une validation verte d’une révision ne peut pas être réutilisée sur une révision modifiée. Les choix éditoriaux tels que classement d’âge, durée annoncée et avertissements exigent des informations de l’auteur et éventuellement revue, pas une déduction automatique prétendument fiable.
