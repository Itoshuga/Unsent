# Bilan de phase 5 — Smartphone virtuel et Player

Date : 2 décembre 2026. Phase autorisée par la demande de poursuivre après livraison du Studio. Le backend reste exclusivement Supabase hébergé `iwuzsagrzmyxnpcsapzt` ; aucun Docker ni Supabase local. La publication et la synchronisation distante des parties restent à la phase 6.

## Parcours livré

Depuis **Mes histoires → projet → Présentation → Tester dans le Player**, le propriétaire ouvre une lecture privée de son brouillon. Une copie valide est figée au démarrage. Une ancienne session propose une reprise explicite sur sa propre copie, même si le brouillon a évolué. Recommencer demande confirmation et remplace la session dans une transaction atomique.

Le téléphone comporte accueil, Messages, Contacts, Notifications et Réglages, selon les applications sélectionnées dans les paramètres du projet. Les noms, participants, biographies, numéros fictifs, couleurs et médias proviennent du projet. Aucun contact, batterie, appel ou compte extérieur n’est artificiellement fabriqué pour remplir l’écran.

La messagerie présente conversations privées/groupes, expéditeurs, texte, images et réponses possibles. Seul un choix actif propose des réponses ; il peut se trouver dans une autre conversation que celle ouverte. La progression ne dépend jamais de la conversation affichée. Les non-lus et notifications internes dérivent des séquences confirmées et des marqueurs de lecture. Aucun accès aux contacts ni permission de notification système n’est demandé.

La fenêtre de lecture garde au plus cinquante messages montés à la fois. Le lecteur peut consulter des pages précédentes et revenir aux derniers messages ; recevoir du contenu ne doit pas le ramener de force en bas s’il relit plus haut. La saisie est une présentation du prochain message réellement en attente d’exécution, sans modifier le temps narratif. Les mouvements réduits et la taille de texte sont réglables ; les préférences générales de réduction des mouvements s’appliquent aussi.

## Images et son

Nouveau module `message.image` v1 : conversation, expéditeur, ressource privée prête, description et légende. Il possède son propre éditeur et le même port `next` que les messages texte. Le registre valide la ressource et le participant ; le moteur conserve la pièce jointe dans son événement et son checkpoint. Une référence narrative protège l’image contre une suppression ordinaire depuis le projet.

Les images utilisent l’endpoint privé existant, avec miniature et visualiseur de l’image traitée, fermé au clavier. Une erreur de média propose un réessai. Une copie locale n’épingle pas encore les octets : un média supprimé ou inaccessible ne devient pas une URL publique ni une fausse image. Les uploads restent JPEG/PNG/WebP traités ; vocaux, vidéo et autres types restent un enrichissement ultérieur, sans faux contrôle de lecture.

Le son de notification est une courte synthèse originale Web Audio, facultative, sans fichier tiers. Il exige une activation par interaction et ne conditionne jamais la progression. La reprise n’émet pas de nouveau les sons de l’historique. La lecture audio sur appareils physiques reste à recetter avant une ouverture publique.

## Simulation dans le Studio

L’action **Simulation** est située dans la barre inférieure. Choisir début d’histoire, chapitre courant, scène courante ou bloc sélectionné, puis lancer la copie et commencer. L’aperçu attend l’enregistrement des blocs appliqués ; les champs encore dans les formulaires n’appartiennent pas au graphe testé.

Le serveur charge le brouillon en une lecture cohérente, vérifie l’identité/propriété et la révision attendue, puis construit une copie exécutable. Les scènes transitivement référencées sont incluses ; les scènes sans rapport encore vides ne bloquent pas le test. Aucune fin ni connexion n’est inventée. Les diagnostics réels des scènes incluses restent visibles. Tester ailleurs que le début n’invente pas la progression précédente : variables aux valeurs initiales.

Le même téléphone, coordinateur et moteur exécutent l’aperçu et la lecture privée. Pause/reprise, horloge 1×/10×/100×, pas d’exécution lorsque la simulation est en pause sur une position exécutable, position courante, blocs parcourus et compteurs de visites sont disponibles. Les variables de test se modifient uniquement dans une simulation en pause, avec validation de type/portée par le moteur. Ces changements n’atteignent jamais le brouillon.

## Persistance et limites

IndexedDB sépare propriétaire/histoire/mode, avec stores distincts pour contrôle, source figée et messages. La transaction compare la version locale, conserve état moteur/attentes/reçus et téléphone, ajoute seulement les nouveaux messages, puis confirme l’affichage et les effets. La source n’est écrite qu’à la création ou au recommencement. Un échec de stockage suspend la lecture et conserve la proposition pour réessai ; un conflit d’onglets bloque la version obsolète. La reprise recompose et valide le checkpoint avec le moteur, sans effacement silencieux.

Le temps actif s’arrête lorsque l’onglet est masqué ou la lecture en pause. L’observation est conservée toutes les deux secondes et lors du masquage ; un crash brutal peut perdre le dernier intervalle non commité, jamais un message confirmé. Les délais écoulés conservent leur échéance absolue. La vitesse de simulation change l’horloge injectée, pas la définition des blocs.

La déconnexion nettoie les sessions locales du propriétaire et ferme les lecteurs des autres onglets de même origine. `localhost` et `127.0.0.1` restent des origines navigateur distinctes ; leurs copies locales ne sont pas une synchronisation interappareils. Aucun nouveau schéma de parties, release distante, catalogue ou publication n’est introduit. Un rechargement hors réseau du frontend n’est pas garanti avant le travail PWA.

## Vérification

**135 tests unitaires**, trois gardes de fixtures, format/lint/typages et build de production réussis. Les cas ajoutés couvrent images/restauration, variables réservées à la simulation, commit avant affichage, échec/réessai, conflit, temps actif/écoulé, taille des commandes restaurables et copie de scène sans contenu inventé. Les neuf formulaires de blocs sont exercés contre les commandes métier réelles.

La recette finale locale passe sur le vrai Supabase : **trois suites API/Storage et trois parcours auteur/Player**, sous Chromium, Firefox et WebKit mobile. Elle vérifie les quatre départs de simulation et le refus d’une révision périmée, panne IndexedDB/réessai, vraie image privée, choix, fin/reprise sans doublon, contacts/préférences, conflit entre onglets, variable temporaire, séparation physique des deux modes, absence d’historique dans le store de contrôle, et accès anonyme refusé aux nouvelles routes.

La [première CI complète `1cab2e4`](https://github.com/Itoshuga/Unsent/actions/runs/46842514821) est verte : 135 tests unitaires, trois gardes, trois suites API/Storage et 28 E2E Chromium/Firefox/WebKit/mobile. La [CI finale du code `72b8a61`](https://github.com/Itoshuga/Unsent/actions/runs/46843720650) est également entièrement verte, avec les mêmes totaux. Après CI, le contrôle SQL confirme **zéro compte de fixture restant**. Les jalons et limites figurent dans [PROGRESS.md](PROGRESS.md).

Le contrôle des **25 bundles JavaScript client** ne trouve aucune des clés serveur configurées. Leur somme gzip toutes routes est de **393,2 Kio**. Les dix chunks clients du manifeste Player, bootstrap du framework inclus, totalisent **195,2 Kio gzip**, sous le budget proposé de 250 Kio. Ces mesures statiques excluent HTML et données ; elles ne certifient ni le temps de chargement réseau ni les budgets de fluidité sur appareils physiques.

## Captures de recette

Histoire et image synthétiques de test, sans contenu publié ni donnée de compte réel.

![Lecture privée sur ordinateur](reviews/phase-5/player-desktop.png)

![Choix narratif sur smartphone](reviews/phase-5/player-mobile.png)

![Débogage des variables dans la simulation](reviews/phase-5/studio-debugger.png)

## Point d’arrêt

Livrer le bilan et attendre validation avant la phase 6. Les budgets de fluidité sur appareils physiques, VoiceOver/NVDA, les formats vocaux/vidéo, les releases et la synchronisation restent explicitement à leurs jalons ; aucune certification n’est annoncée par l’émulation navigateur seule.
