# Refonte de l’édition dans le Studio

## Éditer une scène

Depuis **Mes histoires**, ouvrez le Studio d’une scène. **Canvas** et **Séquence** donnent accès aux mêmes blocs, connexions et modifications. **Tester** lance la simulation de la scène.

### Sur le canvas

Ouvrez **Blocs**, puis double-cliquez sur un type de bloc, utilisez son bouton **+** ou déposez-le sur la grille. Sélectionnez une carte pour modifier ses propriétés. Son en-tête sert à la déplacer. Pour relier deux blocs, partez de la sortie du premier et rejoignez l’entrée du second. Les outils en bas du canvas permettent de passer de la sélection au déplacement de la vue, de zoomer et de recadrer la scène.

Le bouton **Propriétés** ouvre aussi un inspecteur indépendant de la préférence d’édition du compte. **Bloc à modifier** permet de passer directement d’un bloc à un autre. L’onglet **Connexions** donne accès aux destinations et à l’insertion entre deux étapes. La bibliothèque indique alors le point d’insertion.

![Modification du message et de son expéditeur sur un écran de portable](reviews/studio-2026-12/canvas-message.png)

### En séquence, sur téléphone

Une scène vide propose **Commencer une conversation**. Chaque étape du chemin affiche son contenu avec son expéditeur et sa conversation lorsqu’ils sont renseignés. Touchez une étape pour la modifier. **Écrire le message suivant** prolonge le fil. **Insérer après** permet de choisir un autre type de bloc. À un embranchement, choisissez le chemin à suivre.

**Parcourir** donne accès aux autres blocs de la scène, y compris les blocs indépendants. **Organiser** affiche les commandes de sélection et de déplacement des étapes. La rédaction rapide garde le texte en cours pendant la création d’une conversation. La barre du bas regroupe l’ajout, la recherche, l’historique et les autres actions de la scène.

![Édition d’un message en mode Séquence sur téléphone](reviews/studio-2026-12/sequence-message.png)

## Écrire dans plusieurs conversations

Dans **Conversations**, préparez les fils privés et les groupes avec leurs participants. Au moment où un fil doit apparaître sur le téléphone, ajoutez **Début de conversation** dans le Canvas ou la Séquence et sélectionnez ce fil. Les nouveaux blocs **Message texte**, **Message image** et **Choix** reliés à sa suite proposent **Fil connecté**. La liste des expéditeurs affiche uniquement les participants de ce fil. Un choix de réponse exige que le joueur en fasse partie.

Pour écrire une histoire où X parle d’abord en privé, où Y intervient et où un groupe apparaît ensuite :

1. Ouvrez le fil privé de X. Dans **Rédaction rapide**, choisissez X comme expéditeur et activez **Un message par ligne** pour saisir les douze messages en une fois.
2. Après le douzième message, placez un autre **Début de conversation** et choisissez le fil privé de Y. Ajoutez son message annonçant le groupe.
3. À l’endroit où le groupe doit apparaître, placez **Début de conversation** et choisissez le groupe qui réunit X, Y et Z. Le joueur pourra lire les trois fils, chacun avec son propre historique.

Pour un aparté, choisissez une destination dans le bloc de message lui-même. Le message suivant en mode **Fil connecté** reprend le fil défini par la dernière ouverture. Rouvrir un fil conserve son historique. Si des branches issues de fils différents se rejoignent, fixez leur destination commune avec un nouveau **Début de conversation**, ou choisissez une destination explicite dans le bloc. Prévoyez aussi une ouverture lorsqu’une transition entre dans une scène qui doit utiliser le fil connecté.

![Une conversation privée annonce le groupe, puis le bloc suivant ouvre le fil du groupe](reviews/studio-2026-12/connected-conversation.png)

## Organiser les chapitres et les scènes

L’onglet **Scènes** du panneau gauche regroupe les scènes par chapitre. Dépliez un chapitre pour voir ses scènes, leur ordre et leur nombre de blocs. Le nom de la scène ouverte est mis en évidence. **Nouveau chapitre** ajoute un chapitre à l’histoire et **Nouvelle scène** ajoute une scène dans le chapitre choisi.

Utilisez la poignée à gauche d’une ligne pour réordonner les chapitres ou les scènes. Déposez une scène sur le titre d’un chapitre pour l’y ajouter, ou entre deux scènes pour choisir sa position. Le crayon ouvre également les champs **Chapitre** et **Position**, utilisables au clavier comme sur téléphone. Les transitions suivent la scène lorsqu’elle change de chapitre.

La corbeille demande confirmation. Supprimer un chapitre supprime aussi ses scènes. Si vous supprimez la scène ouverte, le Studio ouvre une scène restante. Après la suppression de la dernière scène, il revient aux chapitres de l’histoire.

![Chapitres et scènes dans le panneau gauche du Studio](reviews/studio-2026-12/scene-outline.png)

## Personnages et conversations

**Personnages** et **Conversations** ouvrent chacun leur répertoire dans le panneau gauche. Le bouton d’ajout ouvre le formulaire correspondant. Le crayon permet de modifier une fiche et la corbeille de la supprimer. Un personnage ou une conversation utilisés dans l’histoire restent protégés.

Dans **Nouveau personnage**, seul le nom est obligatoire. Choisissez une photo sur votre appareil ou réutilisez une image de l’histoire. Les photos importées passent par la compression WebP et le stockage privé du projet. La couleur, la biographie et le numéro fictif se trouvent dans **Détails du personnage**.

![Modification de la photo d’un personnage dans le Studio](reviews/studio-2026-12/character-photo.png)

Dans **Nouvelle conversation**, donnez un titre, choisissez le type privé ou groupe et cochez les participants. Si un personnage manque, **Nouveau personnage** ouvre sa fiche en conservant la conversation en cours. Les personnages et conversations enregistrés sont immédiatement disponibles dans les blocs de toutes les scènes.

Le bouton **Nouvelle conversation** du bloc de message et de la rédaction rapide ouvre ce même formulaire en conservant le texte en cours. La liste des expéditeurs propose les participants de la conversation sélectionnée.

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

Les commandes du panneau gauche utilisent les contrôles d’origine, de session, de propriété et de révision du brouillon. Une même transaction déplace la scène et actualise les transitions qui la ciblent. Après l’enregistrement, la session recharge le contexte de la scène et adopte la nouvelle révision. Une réponse perdue peut être redemandée avec le même identifiant de commande. L’historique de blocs vérifie les références avant de restaurer un état antérieur.

Les détails du contrat figurent dans l’[ADR 0009](decisions/0009-direct-block-editing.md). Aucune migration, nouvelle dépendance ou modification de RLS n’est nécessaire.

## Vérifications

Les tests unitaires couvrent notamment les formulaires de blocs, les participants d’une conversation, les brouillons, les étapes indépendantes, les longues séquences et la conservation du texte en rédaction rapide. Le typage du moteur sans DOM est vérifié indépendamment de celui de l’application.

La recette navigateur utilise des histoires synthétiques sur le build de production. Elle vérifie la création et la relecture d’un message, le choix de son expéditeur, les trois emplacements d’édition, le passage d’un bloc à l’autre dans l’inspecteur, l’insertion depuis une fenêtre, l’annulation et la sauvegarde. Sur ordinateur, elle vérifie aussi le double-clic dans la bibliothèque, le dépôt, les connexions par les ports, la sélection multiple et le déplacement de la vue. Sur téléphone, elle utilise l’ajout au toucher.

Les parcours du panneau gauche vérifient la création et l’édition des fiches, l’import d’un portrait privé, le choix de l’expéditeur, la protection des références et la navigation après suppression de la scène ouverte. Le déplacement entre chapitres est exercé à la souris et avec des événements tactiles Chromium. Le profil iPhone utilise aussi les champs **Chapitre** et **Position**.

Les contrôles de mise en page couvrent des largeurs de 320 à 1440 px, les deux langues et les thèmes clair et sombre. Le contrôle mobile utilise WebKit avec un profil iPhone émulé.
