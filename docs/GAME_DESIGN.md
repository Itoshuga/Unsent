# Premier périmètre jouable

Statut : proposition de produit à valider. Il s’agit d’une première tranche de qualité en **alpha privée**, disponible au terme de la phase 6, et non de la totalité du produit commercial. L’espace communautaire complet reste en phase 7.

## Promesse et boucle

Un auteur écrit une histoire sans programmer ; un joueur la vit dans un téléphone fictif crédible. La découverte d’un message mène à une observation, une réponse ou une décision, dont les conséquences sont portées par les variables et conversations. Les moments linéaires restent aussi simples à écrire et à jouer qu’un embranchement.

Boucle de création : définir les personnages → rédiger en séquence → visualiser une branche sur le canvas → simuler avec le vrai moteur → corriger les diagnostics → publier une version stable. Boucle de jeu : ouvrir une conversation → recevoir messages/médias → répondre lorsque demandé → explorer les contacts/notifications → reprendre la partie sans perte.

## Inclus dans la première tranche

| Capacité | Résultat observable à la recette |
| --- | --- |
| Compte | Inscription, confirmation, connexion, récupération et déconnexion réelles ; état privé isolé |
| Histoire | Métadonnées, langue, avertissements, personnages, conversations, variables, chapitres et scènes persistés |
| Rédaction | Ajout successif et insertion de messages, changement d’expéditeur, duplication de segment, historique annuler/rétablir |
| Studio | Canvas d’une scène et mode séquence sur les mêmes données ; inspecteur, liaisons validées, sauvegarde locale/distante |
| Logique | Texte, choix facultatifs, condition, affectation de variable, délai, notification, transition de scène/chapitre et fin |
| Médias | Image consultable avec alternative, vocal lisible avec transcription ; bibliothèque réutilisable et privée |
| Téléphone | Accueil simple, messages privés/groupes, contacts, notifications internes, réglages d’accessibilité ; navigation réelle |
| Simulation | Départ histoire/scène avec préconditions explicites, pause/reprise, accélération, variables et trace ; aucune sauvegarde réelle touchée |
| Progression | Chaque événement significatif durable, reprise après fermeture, restauration après sync sur un second appareil, conflit conservé |
| Publication | Validation, release immuable privée, lancement autorisé ; ajout de chapitre via continuation et migration contrôlée |
| Qualité | Parcours desktop/mobile, clavier, lecteur d’écran, erreurs et absence de réseau traités, licences inventoriées |

Le propriétaire unique constitue le rôle d’auteur initial. Les autres rôles sont anticipés sans interface de coédition. « Publication privée » désigne une version accessible à des testeurs autorisés ; elle n’autorise pas un catalogue public avant les outils de modération.

## Scénario de recette éditoriale

Une fiction originale courte, nom provisoire **Signal de nuit**, à écrire ultérieurement : 10 à 15 minutes, deux chapitres et quatre scènes, deux conversations dont une de groupe, environ 80 à 120 messages, deux images et un vocal avec ressources maîtrisées. Un choix modifie une variable, une condition produit un message différent au chapitre suivant, puis les chemins rejoignent une conclusion commune. Une notification arrive dans une conversation fermée. Une seconde publication ajoute un court chapitre depuis un point de continuation pour tester la mise à jour.

Cette histoire est du contenu éditorial de recette clairement identifié, jamais des évaluations ou utilisateurs fictifs présentés comme une communauté réelle. Un deuxième petit scénario entièrement linéaire vérifie que le créateur n’est pas obligé d’ajouter des choix. Aucun de ces contenus n’est développé en phase 0.

## Hors de cette tranche, maintenu dans la vision

Appels, vidéo, navigateur fictif, réseau social, galerie autonome, notes, calendrier, réactions avancées, saisie libre narrative, choix chronométrés, logique aléatoire/pondérée, listes de variables, fins alternatives éditorialement élaborées et statistiques avancées attendent la phase 8 ou une extension validée. Les modèles doivent pouvoir les accueillir, sans boutons inactifs annonçant des applications inexistantes.

Catalogue public, recherche, pages d’histoires, profils de créateurs, favoris et évaluations arrivent en phase 7. Paiement, abonnement, coédition et marketplace sont exclus sans nouvelle validation. PWA installable et téléchargement hors ligne explicite arrivent en phase 9 ; l’adaptation mobile et la durabilité locale sont exigées bien avant.

## Critères d’acceptation produit

Un nouveau créateur, après introduction courte, vise une conversation de dix messages et son aperçu en moins de dix minutes ; objectif à vérifier avec au moins cinq personnes ne connaissant pas le Studio. Une séquence de cinquante messages peut être écrite au clavier sans placement manuel des nœuds. L’éditeur ne demande jamais de JSON ou d’expression de programmation.

Le joueur peut quitter après chaque message/choix, rouvrir et retrouver les mêmes textes, variables et non-lus ; il peut changer de conversation pendant une attente autorisée. Un choix du premier chapitre reste pris en compte au suivant. Une simulation n’altère aucune vraie partie. Un média manquant et une perte réseau produisent un état explicite, sans faux succès.

Les budgets de performance, tests de reprise et conditions d’accès sont définis dans [TEST_STRATEGY.md](TEST_STRATEGY.md). L’acceptation des fonctionnalités est séparée de la qualité littéraire, sonore et visuelle, qui fait l’objet d’une recette éditoriale.
