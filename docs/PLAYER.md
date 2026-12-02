# Player et smartphone fictif

Statut : Player privé et aperçu commun livrés en phase 5, complétés par la lecture publiée et sa synchronisation en [phase 6](PHASE_6_REVIEW.md). [Bilan et limites](PHASE_5_REVIEW.md), [ADR 0008](decisions/0008-private-player-and-isolated-simulation.md). Les paragraphes concernant les vocaux et les fonctions d’exploitation non décrites dans les bilans restent la cible des prochaines phases. Le téléphone constitue l’environnement de jeu ; la messagerie est une application de cet environnement.

## Conteneur et applications

Desktop : téléphone centré avec proportions confortables, espace extérieur discret pour contexte d’histoire et accessibilité ; aucune imitation de châssis ou marque réelle. Mobile : vue bord à bord, pas de téléphone imbriqué, hauteur dynamique (`dvh` avec alternative), safe areas et clavier virtuel pris en compte. Tablette : taille de lecture limitée, commandes accessibles au toucher.

Un registre UI contrôlé par les mainteneurs décrit pour chaque application `id`, nom traduit, icône, route interne, sélecteur d’état, actions autorisées et politique d’accès. Les paramètres de l’histoire choisissent les applications **déjà implémentées**. Une application non disponible n’est pas montrée avec une fausse action.

Premier ensemble : accueil, messages, contacts, notifications et réglages. La consultation des images/vocaux s’ouvre depuis la messagerie ; elle n’exige pas une galerie autonome. Les applications n’exécutent jamais un bloc elles-mêmes : elles soumettent des commandes/actions validées au coordinateur, qui décide des événements.

## Messagerie et médias

Liste réelle des conversations avec dernier message et non-lus, conversations privées/groupes, en-tête des participants, historique paginé, réponses proposées uniquement quand un choix est actif. Les messages reçus dans une autre conversation mettent à jour son badge et une notification interne ; la conversation ouverte ne contrôle pas leur exécution.

Auto-scroll uniquement si le lecteur est déjà près du bas. S’il relit plus haut, préserver sa position et proposer « Nouveaux messages ». Les pages historiques conservent leur ancre lors d’un chargement précédent. Ne pas monter simultanément des milliers de bulles dans le DOM : commencer par une fenêtre paginée puis virtualiser si les mesures l’imposent, avec alternative accessible.

État d’envoi et lecture dans l’univers fictif provenant du scénario ou de règles documentées, jamais présenté comme une communication réelle. Les délais pilotent l’apparition des messages ; l’animation et l’indicateur de saisie n’en sont que la présentation. Le texte définitif reste accessible avec animations réduites.

Images : miniature optimisée, alternative, visualiseur fermable au clavier, dimensions réservées pour éviter les sauts. Vocaux : lecture/pause, progression, durée connue, transcription toujours accessible, erreur de média explicite. Lancer l’audio après interaction utilisateur ; si le navigateur le bloque, une action visible active les sons sans bloquer la progression. Les formats et encodages retenus feront l’objet d’une matrice de lecture réelle Safari/Chrome/Firefox.

## Immersion et accessibilité

Barre de statut fictive cohérente avec l’horloge narrative ; aucune lecture des vrais contacts, messages ou comptes. Les sons sont originaux/autorisés, courts et facultatifs. Pas de demande d’autorisation de notifications système dans le premier périmètre ; les notifications sont internes au jeu.

Réglages : taille de texte, réduction des animations, volume effets/vocaux, mode silencieux, vitesse lorsque l’auteur autorise l’ajustement, contraste et thème. Contrôles accessibles sans masquer le contenu. Les réglages de confort persistent indépendamment de la release.

Ne pas annoncer chaque fragment de saisie à un lecteur d’écran. Annoncer les nouveaux messages dans une zone live polie contrôlée, avec option de pause et lecture de l’historique par auteur/conversation. Décrire les choix comme actions, permettre clavier/commande tactile et fournir une transcription de tout contenu audio nécessaire à l’histoire.

## Reprise et états limites

Après reprise : restaurer écran, conversation, non-lus, attentes et médias débloqués avant de traiter les nouvelles échéances. Ne pas rejouer les sons/animations de l’ancien historique. Sauvegarder l’état de navigation significatif sans réécrire tous les messages.

État hors connexion : continuer avec la scène et les médias déjà disponibles, indiquer la sync en attente. Si une scène manque, conserver le curseur et proposer de réessayer sans faux message de fin. Contenu retiré : écran de disponibilité distinct d’une erreur de partie. Conflit : résolution avant d’envoyer de nouvelles écritures sur la branche distante.

La même composition Player est embarquée dans le Studio avec un contexte de simulation isolé. Le chrome externe, les outils de trace et l’horloge accélérée changent ; le moteur, les applications et les règles de rendu ne divergent pas.

## Contrat effectivement livré en phase 5

Accès privé du propriétaire depuis le projet, sans catalogue ni publication. Le Studio charge sa copie de simulation à la demande avec contrôle de révision. Le même `PlayerSession` utilise le même cœur ; les applications ne modifient pas directement les états narratifs. Une commande de variable temporaire est refusée hors simulation en pause.

La reprise locale conserve source figée, téléphone, contrôles et attentes. Les nouveaux messages sont ajoutés dans leur propre store, avec CAS et commit avant présentation. Une panne garde la proposition exacte pour réessai ; un conflit d’onglets suspend la version obsolète. La lecture et la simulation ont des clés distinctes. Les réglages de confort sont conservés lors d’un recommencement de la même session, sans prétendre fournir une synchronisation interappareils.

Images : vrai module/éditeur, alternative et visualiseur privé. Le son original optionnel est synthétisé, sans piste tierce. Aucun import vocal/vidéo, appel, galerie autonome ou application supplémentaire n’est exposé. La messagerie monte une fenêtre de cinquante messages, avec consultation du passé et retour aux derniers. Les marqueurs de lecture et notifications ne commandent pas l’exécution.
