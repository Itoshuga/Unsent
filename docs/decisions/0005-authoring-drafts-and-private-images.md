# ADR 0005 — Brouillons d’auteur et images privées

Date : 1 décembre 2026. Statut : décisions de phase 3, implémentation progressive. Voir PROGRESS pour les fonctions réellement livrées.

## Brouillon et histoire exécutable

Un auteur doit pouvoir enregistrer un chapitre vide ou une scène sans point d’entrée. `draftVersion: 1` décrit cet agrégat de travail ; le format narratif exécutable `1.0.0` conserve ses exigences. Le brouillon réutilise les schémas de définitions et les modules métier du moteur ; un adaptateur explicite valide sa conversion. Aucun faux bloc de fin ou histoire synthétique pour donner l’illusion d’un contenu jouable.

La phase 3 ajoute aux personnages des informations d’auteur (biographie, téléphone fictif, couleur). Elles sont conservées dans le brouillon ; l’adaptateur moteur actuel projette uniquement les champs du format initial. Le téléphone et le rendu Player exploiteront leurs propres champs versionnés lors de leur phase. Les champs privés d’auteur ne sont pas publiés implicitement.

Les commandes sont pures et injectent leurs IDs. Une copie de scène/chapitre remappe les adresses qualifiées, les blocs, connexions et variables de scène ; les personnages, conversations et variables globales restent partagés dans l’histoire. Un déplacement interchapitre conserve la scène et adapte les transitions qui la ciblent. Supprimer une définition encore référencée est refusé avec un diagnostic. Les variables de scène disparaissent avec une scène supprimable. Les extensions futures devront conserver les conventions de références structurées ou fournir leur remappeur avant activation.

## Persistance prévue

Tables distinctes pour histoire/propriétaire, révision de brouillon, chapitres, scènes avec graphes JSONB, personnages, conversations/participants et variables. Les graphes ne sont pas fragmentés en lignes de messages. Un patch contient uniquement les entités modifiées ; une modification de synopsis ne réécrit pas les scènes. Une révision commune et des reçus de commande assurent comparaison de version et reprise idempotente, sans dernier écrivain silencieux.

Les lectures appliquent RLS et propriétaire. Les écritures transactionnelles passent par des fonctions ciblées ; les rôles publics ne peuvent pas modifier directement les tables et contourner la révision. Si une fonction privée privilégiée est nécessaire, elle fixe son search_path, vérifie l’acteur et limite explicitement ses droits d’exécution. Aucun droit de publication n’est introduit.

Le chargement initial de gestion matérialise l’agrégat pour contrôler les références. Le Studio devra charger les graphes utiles par scène et enrichir l’index de références ; la phase 3 ne crée pas de canvas global. Les tableaux de gestion ne rendent aucun graphe ni moteur simplifié.

## Ressources

Premier traitement complet : images JPEG/PNG/WebP nécessaires aux couvertures et avatars. Vérification réelle du décodage, bornes de taille/dimensions, normalisation WebP sans métadonnées et miniature. Sharp déjà présent via Next devient une dépendance directe exacte si utilisé, avec inventaire et notices mis à jour. Pas d’import arbitraire d’URL ni de SVG d’auteur. Audio/vidéo et transcodage seront ajoutés avec leurs usages Player ; aucune UI inactive ne les propose actuellement.

Les objets immuables appartiennent au créateur ; une liaison par histoire conserve nom, description alternative et déclaration de droits. La réutilisation d’une image et la copie d’une histoire peuvent partager les octets chez ce même propriétaire, sans double upload ni mélange de propriétaires. Le retrait d’une liaison ne supprime pas un fichier utilisé dans une autre histoire. Couvertures et avatars restent des références d’actifs stables.

Bucket privé ; lecture après autorisation avec un cache privé et sans optimisation Next publique. Les écritures de fichiers doivent être réservées au traitement serveur pour empêcher le contournement du décodage et des quotas. Une éventuelle clé secrète est strictement serveur, dans l’environnement ignoré, jamais NEXT_PUBLIC ni envoyée au navigateur ; elle ne remplace pas le client utilisateur pour les opérations de brouillon. Ses appels média vérifient d’abord l’identité et le propriétaire, puis passent par une interface limitée.

L’envoi et la suppression sont des opérations réessayables avec états explicites. Un échec de stockage ne doit pas produire un actif prêt fictif ni faire disparaître silencieusement une suppression en attente. Les quotas servent à borner les ressources techniques ; aucune monétisation ou limitation payante.

La phase 3 se termine par tests des commandes, transactions, droits directs API/base/Storage et parcours de gestion sur desktop/mobile, puis bilan. La phase 4 nécessite une nouvelle validation.

## Formulaires et conflits constatés en recette

Une action serveur refusée peut provoquer un rendu React avec une révision plus récente. Remonter le formulaire sur cette révision détruisait l’erreur et les saisies ; mettre à jour seulement l’action aurait permis de soumettre les anciennes valeurs avec une révision neuve. Le formulaire conserve donc l’action et sa base jusqu’à rechargement explicite. Après succès, navigation complète vers la destination interne pour récupérer une base fraîche. Ce choix simple concerne les formulaires de gestion, pas le futur coordinateur d’édition/autosauvegarde du Studio.

Les reprises Storage/SQL sont testées, mais ne constituent pas une garantie face à toute interruption de processus. Une réconciliation périodique de l’inventaire, les sauvegardes d’objets et la compaction des reçus restent à livrer avant ouverture commerciale ; aucun worker inexistant n’est annoncé.
