# Refonte de l’édition dans le Studio

## Éditer une scène

Depuis **Mes histoires**, ouvrez le Studio d’une scène. **Canvas** et **Séquence** donnent accès aux mêmes blocs, connexions et modifications. **Tester** lance la simulation de la scène.

### Sur le canvas

Ouvrez **Blocs**, puis double-cliquez sur un type de bloc, utilisez son bouton **+** ou déposez-le sur la grille. Sélectionnez une carte pour modifier ses propriétés. Son en-tête sert à la déplacer. Pour relier deux blocs, partez de la sortie du premier et rejoignez l’entrée du second. Les outils en bas du canvas permettent de passer de la sélection au déplacement de la vue, de zoomer et de recadrer la scène.

Le bouton **Propriétés** ouvre aussi un inspecteur indépendant de la préférence d’édition du compte. **Bloc à modifier** permet de passer directement d’un bloc à un autre. L’onglet **Connexions** donne accès aux destinations et à l’insertion entre deux étapes. La bibliothèque indique alors le point d’insertion.

![Modification du message et de son expéditeur sur un écran de portable](reviews/studio-2026-12/canvas-message.png)

### En séquence, sur téléphone

Une scène vide propose **Écrire un message**. Chaque étape du chemin affiche son contenu avec son expéditeur et sa conversation lorsqu’ils sont renseignés. Touchez une étape pour la modifier. **Écrire le message suivant** prolonge le fil. **Insérer après** permet de choisir un autre type de bloc. À un embranchement, choisissez le chemin à suivre.

**Parcourir** donne accès aux autres blocs de la scène, y compris les blocs indépendants. **Organiser** affiche les commandes de sélection et de déplacement des étapes. La rédaction rapide garde le texte en cours pendant la création d’une conversation. La barre du bas regroupe l’ajout, la recherche, l’historique et les autres actions de la scène.

![Édition d’un message en mode Séquence sur téléphone](reviews/studio-2026-12/sequence-message.png)

## Conversation et expéditeur

**Personnages** et **Conversations**, à côté de **Scènes** et **Blocs**, ouvrent les répertoires de l’histoire. Pour créer une conversation, indiquez son titre, choisissez le type privé ou groupe et cochez les participants. **Nouveau personnage** permet d’ajouter un participant au milieu de cette saisie. Après l’enregistrement, la conversation et ses participants sont disponibles dans les blocs de toutes les scènes.

Une histoire neuve ne contient pas encore de conversation. Le message indique cette situation au lieu de présenter une liste vide sans explication. **Gérer les conversations** ouvre une fenêtre pour créer un personnage puis une conversation avec ses participants, en conservant le texte déjà rédigé.

Une fois la conversation choisie, la liste des expéditeurs contient ses participants. Un changement de conversation conserve l’expéditeur s’il appartient à la nouvelle conversation, sinon choisit un participant adapté. Les sélecteurs restent utilisables pendant l’édition ; le test vérifie aussi la conservation du focus et relit les identifiants réellement enregistrés.

Ce dialogue permet la création et la consultation des ressources partagées. Leur modification complète, leurs avatars et leur suppression restent dans les onglets Personnages et Conversations du projet.

![Création d’une conversation privée dans le Studio](reviews/studio-2026-12/new-conversation.png)

## Menu contextuel

Dans les deux vues, faites un clic droit sur un bloc pour le copier, le dupliquer ou le supprimer. Si ce bloc appartient à une sélection multiple, l’action porte sur cette sélection. Au clavier, utilisez **Maj + F10** sur le bloc ou la surface, puis les flèches et **Entrée**. **Échap** ferme le menu. Les champs de texte conservent leur menu d’édition habituel.

Sur le fond du **Canvas**, **Coller** place la copie au point cliqué et **Organiser** aligne puis recadre les blocs. Sur le fond de la **Séquence**, **Coller** prolonge le chemin affiché quand il possède une sortie libre. Sinon la copie s’ouvre comme chemin indépendant. **Organiser** affiche les commandes pour réordonner les étapes.

![Menu contextuel d’un bloc sur le canvas](reviews/studio-2026-12/block-menu.png)

## Préférence du compte

**Compte → Votre espace de création** propose trois emplacements : dans le bloc, panneau latéral droit, fenêtre dédiée. Le menu de préférences du Studio permet également de changer ce réglage. Il est sauvegardé sur le compte, relu après navigation et conserve les autres métadonnées du profil. Les préférences d’apparence existantes restent disponibles.

Sur écran compact, la bibliothèque et l’inspecteur s’ouvrent dans des panneaux défilants. Ils se ferment avec leur bouton de fermeture, Échap ou un appui sur le fond. Le focus revient à la commande d’ouverture. Les libellés **Canvas** et **Séquence** restent visibles sur téléphone.

![Préférences du compte](reviews/studio-2026-12/account-preferences.png)

## Brouillons et protection des données

Un bloc peut être enregistré avant que tous ses champs soient renseignés. Il porte alors explicitement `draft: true` et l’état **À configurer**. Les sorties restent disponibles pendant la rédaction. Le marqueur est retiré quand la configuration est valide. Le Player et la simulation refusent une scène comportant un bloc inachevé et affichent un diagnostic ; le schéma exécutable du moteur reste strict.

Les références renseignées doivent toujours être valides. Une version inconnue, un personnage inexistant ou une connexion vers une sortie absente ne sont pas acceptés. Les blocs incomplets et leurs positions sont restaurables et copiables dans le même cadre de validation que les blocs prêts.

La création des ressources passe par les commandes métier existantes et une route limitée aux personnages et conversations, avec vérification de session et d’origine. La session enregistre les modifications avant la transaction, suspend son autosauvegarde, puis adopte le contexte et la révision retournés sans perdre le document local ou son historique. Empreintes, révisions et reçus protègent contre les modifications concurrentes. Une réponse perdue se rejoue avec le même identifiant sans créer de doublon. Les images utilisent cette même coordination et conservent leur import privé avec compression Sharp déjà livré.

Les détails du contrat figurent dans l’[ADR 0009](decisions/0009-direct-block-editing.md). Aucune migration, nouvelle dépendance ou modification de RLS n’est nécessaire.

## Vérifications

Les tests unitaires couvrent notamment les formulaires de blocs, les participants d’une conversation, les brouillons, les étapes indépendantes, les longues séquences et la conservation du texte en rédaction rapide. Le typage du moteur sans DOM est vérifié indépendamment de celui de l’application.

La recette navigateur utilise des histoires synthétiques sur le build de production. Elle vérifie la création et la relecture d’un message, le choix de son expéditeur, les trois emplacements d’édition, le passage d’un bloc à l’autre dans l’inspecteur, l’insertion depuis une fenêtre, l’annulation et la sauvegarde. Sur ordinateur, elle vérifie aussi le double-clic dans la bibliothèque, le dépôt, les connexions par les ports, la sélection multiple et le déplacement de la vue. Sur téléphone, elle utilise l’ajout au toucher.

Les contrôles de mise en page couvrent des largeurs de 320 à 1440 px, les deux langues et les thèmes clair et sombre. Le contrôle mobile utilise WebKit avec un profil iPhone émulé.
