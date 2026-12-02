# Refonte de l’édition dans le Studio

Recette du 2 décembre 2026. Ajustement demandé après la phase 5 ; aucune phase de publication n’est commencée.

## Parcours de création

La bibliothèque ajoute immédiatement un bloc au double-clic, au clavier ou par glisser-déposer. Sur écran compact, une activation simple ajoute le bloc et ferme le panneau. Le canvas utilise la position du dépôt ; la séquence propose des zones avant et après les blocs. Une insertion linéaire conserve les connexions existantes et déplace le point d’entrée si nécessaire. Les insertions ambiguës créent un bloc indépendant avec une explication.

Le bloc sélectionné expose ses propriétés directement dans les deux vues. La rédaction rapide reste disponible, repliée pour libérer l’espace. La bibliothèque est filtrable ; les poignées, l’état de configuration, les sorties et les commandes de fermeture sont explicites. Le canvas conserve déplacement, sélection multiple, connexions, recherche, disposition, mini-carte et historique partagé avec la séquence.

Les propriétés rejoignent immédiatement la session et son autosauvegarde. Il n’y a plus de confirmation « Insérer le bloc » ni « Appliquer » pour chaque changement. Une saisie continue forme une étape d’historique ; changer de champ ouvre une nouvelle étape. Annuler une propriété conserve le bloc sélectionné. Les sélecteurs et champs gardent une identité React stable pendant les changements.

## Conversation et expéditeur

Une histoire neuve ne contient pas encore de conversation. Le message indique cette situation au lieu de présenter une liste vide sans explication. **Gérer les conversations** ouvre une fenêtre pour créer un personnage puis une conversation avec ses participants, en conservant le texte déjà rédigé.

Une fois la conversation choisie, la liste des expéditeurs contient ses participants. Un changement de conversation conserve l’expéditeur s’il appartient à la nouvelle conversation, sinon choisit un participant adapté. Les sélecteurs restent utilisables pendant l’édition ; le test vérifie aussi la conservation du focus et relit les identifiants réellement enregistrés.

Ce dialogue permet la création et la consultation des ressources partagées. Leur modification complète, leurs avatars et leur suppression restent dans les onglets Personnages et Conversations du projet.

![Message et configuration dans la séquence](reviews/studio-2026-12/sequence-desktop.png)

## Préférence du compte

**Compte → Votre espace de création** propose trois emplacements : dans le bloc, panneau latéral droit, fenêtre dédiée. Le menu de préférences du Studio permet également de changer ce réglage. Il est sauvegardé sur le compte, relu après navigation et conserve les autres métadonnées du profil. Les préférences d’apparence existantes restent disponibles.

Sur tablette et mobile, le panneau latéral occupe l’espace de travail lorsqu’il est ouvert. Les fenêtres ont une hauteur limitée avec défilement, fermeture par Échap, gestion du focus et protection pendant une opération en cours. Les champs utilisent une taille de texte adaptée au mobile. Le menu reste sous la barre d’outils ; les libellés de changement de vue s’effacent sur les écrans étroits pour conserver les commandes dans le cadre.

![Préférences du compte](reviews/studio-2026-12/account-preferences.png)

## Brouillons et protection des données

Un bloc peut être enregistré avant que tous ses champs soient renseignés. Il porte alors explicitement `draft: true` et l’état **À configurer**. Les sorties restent disponibles pendant la rédaction. Le marqueur est retiré quand la configuration est valide. Le Player et la simulation refusent une scène comportant un bloc inachevé et affichent un diagnostic ; le schéma exécutable du moteur reste strict.

Les références renseignées doivent toujours être valides. Une version inconnue, un personnage inexistant ou une connexion vers une sortie absente ne sont pas acceptés. Les blocs incomplets et leurs positions sont restaurables et copiables dans le même cadre de validation que les blocs prêts.

La création des ressources passe par les commandes métier existantes et une route limitée aux personnages et conversations, avec vérification de session et d’origine. La session enregistre les modifications avant la transaction, suspend son autosauvegarde, puis adopte le contexte et la révision retournés sans perdre le document local ou son historique. Empreintes, révisions et reçus protègent contre les modifications concurrentes. Une réponse perdue se rejoue avec le même identifiant sans créer de doublon. Les images utilisent cette même coordination et conservent leur import privé avec compression Sharp déjà livré.

Les détails du contrat figurent dans l’[ADR 0009](decisions/0009-direct-block-editing.md). Aucune migration, nouvelle dépendance ou modification de RLS n’est nécessaire.

## Vérifications

Format, ESLint sans avertissement, typages applicatif et cœur sans DOM, build de production et **153 tests unitaires** passent. Les neuf formulaires modulaires utilisent les commandes réelles dans leurs tests. Les nouveaux cas couvrent blocs inachevés, ports, références, refus du Player, presse-papiers, insertion avant l’entrée, historique groupé et adoption de contexte pendant des changements locaux.

Les **14 parcours E2E ciblés** passent sur Chromium, Firefox et Safari mobile, sur le build de production. Ils couvrent l’auteur, les onglets du projet et les conflits existants, ainsi que l’ajout immédiat, la création de conversations, les expéditeurs, les trois emplacements et la préférence du compte après rechargement. Le glisser-déposer natif, les connexions par les ports, les positions relues à distance, l’insertion avant l’entrée et l’historique sont vérifiés sur Chromium et Firefox. Le cas de glisser-déposer desktop est intentionnellement exclu du profil tactile, qui vérifie l’ajout par toucher.

Le parcours Chromium interrompt une réponse après l’écriture réelle d’un personnage, réessaie et confirme l’absence de doublon. Il vérifie également le refus d’une commande hors périmètre, d’une origine étrangère et d’une session absente. Les trois suites API/Storage et les trois gardes de fixtures existantes passent. Les comptes synthétiques, leurs sessions et leurs données sont nettoyés après chaque recette ; aucun média du projet n’est utilisé comme fixture.

Contrôle supplémentaire de la séquence et du menu sur sept largeurs : **320, 375, 620, 768, 834, 1101 et 1440 px**. Fenêtre à 320 px, français/anglais et thèmes clair/sombre sont vérifiés. Les captures de ce dossier utilisent uniquement une histoire synthétique.

La prévisualisation isolée sur 3100 est arrêtée après recette. Le serveur utilisateur sur 3000 est préservé ; accueil et connexion répondent HTTP 200 sur localhost et 127.0.0.1. Le socle `6b26cc8` et l’interface `693538e` sont enregistrés localement ; aucun push ni déploiement n’est effectué dans cette intervention.

## Limites de la recette

Le glisser-déposer de la bibliothèque est un geste desktop ; le parcours tactile utilise l’ajout par activation simple. Le canvas conserve ses interactions tactiles de déplacement et zoom. Le mode Séquence reste le parcours privilégié sur téléphone.

Le problème du pilote souris WebKit desktop sur cet hôte macOS, isolé lors de la recette précédente, subsiste dans l’environnement de test. Aucune validation locale de ce profil n’est revendiquée ; les clics ne sont pas forcés. Safari mobile est testé avec des gestes tactiles natifs. Cette recette ne certifie pas les performances sur appareils physiques ni l’ensemble des fonctionnalités prévues à long terme dans la vision du projet.

![Studio en thème sombre](reviews/studio-2026-12/sequence-dark.png)

![Édition sur petit écran](reviews/studio-2026-12/sequence-mobile.png)
