
# AGENTS.md — Vision officielle et directives de développement

## 1. Vision du projet

Nous souhaitons développer un jeu vidéo indépendant accessible depuis un navigateur web, accompagné d'une plateforme communautaire permettant la création, la publication et la découverte d'histoires narratives interactives se déroulant principalement à travers un smartphone fictif.

Le projet doit atteindre le niveau de qualité d'un véritable jeu indépendant commercial disponible sur Steam.

Un utilisateur découvrant le produit doit avoir le sentiment qu'il a été conçu par un véritable studio indépendant, et non qu'il s'agit d'une démonstration technique, d'un prototype ou d'un projet généré à la va-vite par une intelligence artificielle.

Le projet doit être :

- Complet.
- Cohérent.
- Immersif.
- Moderne.
- Visuellement soigné.
- Performant.
- Accessible.
- Maintenable.
- Évolutif.
- Compatible avec les ordinateurs, tablettes et smartphones.
- Exploitable commercialement avec des licences appropriées.

Nous ne cherchons pas à reproduire intégralement un produit existant, mais à construire une plateforme disposant de sa propre identité, de son propre moteur narratif et de son propre écosystème communautaire.

Le nom définitif du projet reste à déterminer.

---

## 2. Inspirations

Les principales inspirations du projet sont :

- Seen : immersion narrative à travers des conversations fictives.
- Friendzoné : interactions narratives et relations entre personnages.
- Duskwood : exploitation narrative d'un smartphone.
- SIMULACRA : immersion dans un environnement téléphonique fictif.
- Twine : liberté de création narrative et ramifications scénaristiques.
- Figma : ergonomie et qualité des outils de création.
- Unreal Engine Blueprint : architecture des éditeurs nodaux.
- Wattpad : publication et découverte communautaire.
- Steam Workshop : valorisation des créations des utilisateurs.

Ces inspirations doivent servir à comprendre les qualités de chaque produit, sans reproduire leurs ressources, leurs interfaces propriétaires ou leurs éléments protégés.

Le projet doit disposer d'une identité graphique, sonore et fonctionnelle originale.

---

## 3. Piliers fondamentaux

Le projet repose sur trois piliers principaux.

### 3.1. Studio

Un environnement de création permettant à n'importe quel utilisateur, sans connaissances en programmation, de concevoir ses propres histoires interactives.

### 3.2. Player

Un moteur de jeu permettant de vivre les histoires à travers un smartphone virtuel, interactif et immersif.

### 3.3. Community

Une plateforme communautaire permettant de publier, découvrir, partager, évaluer et jouer aux histoires créées par les utilisateurs.

Ces trois piliers doivent partager une architecture commune, sans être étroitement couplés.

---

## 4. Exigences générales de qualité

Tu dois agir comme un architecte logiciel senior, un développeur full-stack expérimenté, un game designer et un spécialiste UX/UI travaillant au sein d'un studio professionnel.

Chaque décision doit être prise dans une perspective de maintenance et d'exploitation à long terme.

Il est interdit de privilégier une solution rapide si celle-ci compromet durablement la qualité du projet.

Il faut notamment éviter :

- Les architectures monolithiques mal structurées.
- Les composants excessivement volumineux.
- La duplication de logique.
- Les données métier codées en dur.
- Les dépendances inutiles.
- Les fonctionnalités artificiellement simulées.
- Les boutons sans comportement réel.
- Les interfaces génériques sans identité.
- Les données fictives utilisées pour masquer une fonctionnalité manquante.
- Les contournements temporaires non documentés.
- L'accumulation de dette technique.
- La complexité injustifiée.
- La surarchitecture prématurée.

Les fonctionnalités doivent être réellement opérationnelles, testées et intégrées de manière cohérente au reste du produit.

Ne jamais présenter une fonctionnalité comme terminée si elle ne l'est pas réellement.

---

## 5. Plateformes cibles

Le projet est avant tout une application web.

Il doit être compatible avec :

- Windows.
- macOS.
- Linux.
- iOS.
- Android.
- Chrome.
- Firefox.
- Safari.
- Edge.

L'expérience doit être optimisée pour :

- Les ordinateurs de bureau.
- Les ordinateurs portables.
- Les écrans haute résolution.
- Les tablettes.
- Les smartphones.

La compatibilité mobile doit être prise en compte dès les premières décisions architecturales et graphiques.

Elle ne doit pas être considérée comme une fonctionnalité secondaire à développer une fois la version PC terminée.

Une architecture compatible avec une Progressive Web App (PWA) doit être anticipée.

Une éventuelle distribution sous forme d'application native ou de jeu Steam pourra être étudiée ultérieurement, sans remettre en question l'architecture principale.

---

## 6. Stack technique

La stack suivante constitue une proposition de référence qui devra être étudiée et validée pendant la phase de préproduction.

### Frontend

- Next.js avec App Router.
- React.
- TypeScript en mode strict.
- Tailwind CSS.
- React Flow pour l'éditeur nodal.
- Zustand pour les états locaux complexes.
- Motion pour les animations.
- Lucide pour les icônes.

### Backend

- Supabase.
- PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Supabase Realtime uniquement lorsque son utilisation est réellement justifiée.

### Validation et persistance

- Zod.
- IndexedDB pour la persistance locale.
- Système de synchronisation entre les données locales et distantes.

### Audio

- Web Audio API et/ou Howler.js selon les besoins identifiés.

### Tests

- Vitest.
- Testing Library.
- Playwright.

### Qualité du code

- ESLint.
- Prettier.
- TypeScript strict.
- Intégration continue.

Ne pas installer automatiquement toutes les dépendances proposées.

Chaque dépendance doit répondre à un besoin réel, être maintenue, disposer d'une licence compatible avec une exploitation commerciale et être justifiée.

Vérifier la compatibilité des versions avant toute installation.

Toute modification importante de la stack doit être documentée et motivée.

---

## 7. Architecture générale

L'application doit être organisée autour de domaines métier clairement séparés.

Les principaux domaines sont :

- Authentification.
- Utilisateurs.
- Profils.
- Histoires.
- Chapitres.
- Scènes.
- Personnages.
- Conversations.
- Ressources multimédias.
- Blocs narratifs.
- Moteur narratif.
- Variables.
- Studio.
- Smartphone virtuel.
- Player.
- Progression.
- Publication.
- Communauté.
- Bibliothèque personnelle.
- Modération.
- Administration.

Les couches métier doivent être indépendantes des composants d'interface.

Le moteur narratif ne doit notamment pas dépendre de React, de React Flow ou de la structure visuelle du Studio.

React Flow doit uniquement être considéré comme un outil de représentation et de manipulation graphique des scénarios.

Les données narratives doivent pouvoir être exécutées indépendamment de leur représentation graphique.

Ne pas créer de microservices prématurément. Privilégier initialement une architecture modulaire cohérente et évolutive.

---

## 8. Structure des histoires

Une histoire constitue un projet narratif indépendant.

Elle doit pouvoir contenir :

- Un titre.
- Un synopsis.
- Une couverture.
- Une description.
- Un ou plusieurs auteurs selon les futures permissions.
- Une langue principale.
- Des genres.
- Des tags.
- Une classification d'âge.
- Des avertissements de contenu.
- Des paramètres narratifs.
- Des paramètres graphiques.
- Des personnages.
- Des conversations.
- Des ressources multimédias.
- Des variables globales.
- Des chapitres.
- Des scènes.
- Des fins alternatives.
- Des versions publiées.

La hiérarchie narrative principale est la suivante :

Histoire
    Chapitres
        Scènes
            Blocs narratifs

Les personnages, les conversations, les ressources et les variables peuvent être partagés entre plusieurs chapitres.

Une histoire doit pouvoir être entièrement linéaire ou comporter de nombreuses ramifications.

Aucune mécanique de choix ne doit être imposée aux créateurs.

---

## 9. Gestion des chapitres et des scènes

Chaque histoire peut contenir plusieurs chapitres.

Chaque chapitre peut être divisé en plusieurs scènes afin de faciliter l'organisation de scénarios complexes.

Les créateurs doivent pouvoir :

- Créer un chapitre.
- Renommer un chapitre.
- Dupliquer un chapitre.
- Supprimer un chapitre.
- Réorganiser les chapitres.
- Créer et organiser des scènes.
- Définir les points d'entrée et de sortie.
- Connecter différentes scènes.
- Connecter différents chapitres.
- Tester un chapitre indépendamment.
- Publier progressivement leur histoire.

Un chapitre ne doit pas nécessairement être exécuté selon un ordre strictement linéaire.

Le moteur doit permettre des transitions conditionnelles entre les scènes et les chapitres.

Les données narratives globales doivent être conservées lors des transitions.

---

## 10. Studio de création

Le Studio constitue l'environnement principal de création des histoires.

Il doit offrir une expérience comparable à celle d'un véritable logiciel créatif professionnel, tout en restant accessible aux utilisateurs débutants.

L'interface desktop doit notamment comporter :

- Une barre d'outils supérieure.
- Une navigation entre les chapitres et les scènes.
- Une bibliothèque de blocs narratifs.
- Un canvas central.
- Un inspecteur de propriétés.
- Un aperçu du smartphone virtuel.
- Des outils de simulation et de débogage.

L'organisation précise devra être étudiée durant la préproduction.

Les différents panneaux doivent pouvoir être réduits ou masqués lorsque cela améliore l'espace de travail.

Le Studio doit éviter les interfaces surchargées.

Les fonctionnalités avancées doivent être accessibles progressivement, sans rendre les fonctionnalités élémentaires difficiles à utiliser.

Un utilisateur débutant doit pouvoir créer sa première conversation en quelques minutes.

---

## 11. Canvas narratif

Le canvas doit être un espace de travail infini permettant de représenter les événements narratifs sous forme de blocs connectés.

Il doit prendre en charge :

- Le déplacement libre.
- Le zoom.
- Le dézoom.
- Le déplacement du canvas.
- Le glisser-déposer.
- Les connexions entre blocs.
- La sélection individuelle.
- La sélection multiple.
- La duplication.
- Le copier-coller.
- La suppression.
- L'annulation.
- Le rétablissement.
- Les raccourcis clavier.
- Les menus contextuels.
- Les groupes de blocs.
- Les commentaires et annotations.
- La recherche.
- Le recentrage.
- Une mini-carte.
- L'organisation automatique des blocs.
- La sauvegarde automatique.
- La validation des connexions.

Les positions graphiques des blocs doivent être séparées de leur logique narrative.

Le déplacement d'un bloc ne doit jamais modifier son comportement dans le moteur narratif.

Le canvas doit rester performant sur des histoires de grande taille.

Il faut anticiper la virtualisation, la limitation des rendus inutiles et le chargement des données par scène.

Il ne faut pas charger systématiquement l'intégralité des chapitres d'une histoire dans un seul canvas.

---

## 12. Expérience de rédaction

Le canvas ne doit pas rendre la rédaction de longues conversations fastidieuse.

Créer une conversation de cinquante messages ne doit pas nécessiter cinquante opérations complexes de placement et de connexion manuelle.

Le Studio doit permettre :

- L'ajout rapide d'un message après un autre.
- La connexion automatique de blocs lorsque cela est pertinent.
- La rédaction de plusieurs messages successifs.
- La modification rapide de l'expéditeur.
- La duplication d'une séquence.
- L'insertion d'un bloc entre deux blocs existants.
- La navigation entre les messages au clavier.
- La transformation d'une séquence linéaire en branche narrative.

Il faut étudier un mode de rédaction séquentiel permettant de travailler comme dans un éditeur de conversation traditionnel.

Le mode séquentiel et le canvas doivent manipuler exactement les mêmes données narratives.

Il ne doit pas exister deux systèmes narratifs concurrents.

---

## 13. Architecture modulaire des blocs

Le système de blocs constitue l'un des fondements techniques les plus importants du projet.

Il doit être pensé dès le début comme une architecture extensible permettant d'ajouter de nouveaux types de blocs sans réécrire le moteur narratif.

Chaque type de bloc doit disposer de son propre module ou dossier.

Exemple indicatif :

    blocks/
        message/
            definition.ts
            schema.ts
            executor.ts
            editor.tsx
            node.tsx
            renderer.tsx
            migrations.ts
            tests/
            index.ts

        image/
        voice/
        video/
        notification/
        choice/
        condition/
        delay/

Cette organisation est indicative et peut être améliorée pendant la préproduction.

Chaque module doit pouvoir définir, selon ses besoins :

- Un identifiant unique.
- Une version.
- Un nom.
- Une description.
- Une catégorie.
- Une icône.
- Des valeurs par défaut.
- Un schéma de validation.
- Des ports d'entrée.
- Des ports de sortie.
- Des propriétés configurables.
- Une représentation dans le canvas.
- Un éditeur de propriétés.
- Un comportement d'exécution.
- Une représentation dans le Player.
- Des règles de validation.
- Des migrations de données.
- Des tests unitaires.

Un registre central doit permettre de découvrir et d'enregistrer les différents types de blocs.

Le moteur ne doit pas reposer sur un immense ensemble de conditions spécifiques à chaque type de bloc.

Les blocs doivent communiquer avec le moteur via des interfaces explicites et documentées.

L'ajout d'un nouveau bloc doit nécessiter le moins de modifications possible en dehors de son propre module.

Tous les blocs ne nécessitent pas nécessairement un renderer ou une représentation visuelle dans le Player.

Les extensions sont développées et validées par les mainteneurs du projet.

Les utilisateurs ne doivent pas pouvoir injecter ou exécuter arbitrairement du JavaScript dans leurs histoires.

---

## 14. Catalogue des blocs narratifs

Le catalogue suivant représente la vision fonctionnelle à long terme.

Il ne doit pas être intégralement implémenté lors de la première phase.

### 14.1. Communication

- Message texte.
- Message image.
- Message vocal.
- Message vidéo.
- Message document.
- GIF.
- Sticker.
- Emoji.
- Réaction à un message.
- Modification d'un message.
- Suppression d'un message.
- Réponse à un message précis.
- Transfert de message.
- Conversation privée.
- Conversation de groupe.

### 14.2. Immersion

- Notification.
- Attente.
- Indicateur de saisie.
- Accusé de réception.
- Accusé de lecture.
- Changement de statut.
- Connexion d'un personnage.
- Déconnexion d'un personnage.
- Vibration.
- Effet sonore.
- Musique d'ambiance.
- Changement de date.
- Changement d'heure.
- Changement de fond d'écran.

### 14.3. Appels

- Appel entrant.
- Appel sortant.
- Appel manqué.
- Appel accepté.
- Appel refusé.
- Message vocal de répondeur.
- Fin d'appel.

### 14.4. Logique narrative

- Choix du joueur.
- Choix chronométré.
- Condition.
- Modification de variable.
- Comparaison de variables.
- Événement aléatoire.
- Sélection pondérée.
- Attente d'une action.
- Modification d'une relation.
- Saisie de texte.
- Vérification d'un mot-clé.
- Déclenchement d'un événement.
- Branchement.
- Fusion de branches.

### 14.5. Smartphone

- Ajout d'un contact.
- Suppression d'un contact.
- Modification d'un contact.
- Ouverture d'une application.
- Déverrouillage d'une application.
- Ajout d'une photographie.
- Ajout d'une note.
- Réception d'un e-mail.
- Publication sur un réseau social fictif.
- Déblocage d'un contenu.

### 14.6. Système narratif

- Début d'une scène.
- Fin d'une scène.
- Transition de scène.
- Transition de chapitre.
- Début d'histoire.
- Fin d'histoire.
- Fin alternative.
- Point de sauvegarde.
- Pause narrative.

Le système doit rester ouvert à de nouveaux types de blocs.

---

## 15. Moteur narratif

Le moteur narratif doit être indépendant du Studio et du Player.

Il constitue la source de vérité concernant l'exécution des histoires.

Il doit notamment être capable de :

- Charger une version d'une histoire.
- Valider les données narratives.
- Initialiser une partie.
- Exécuter un bloc.
- Produire des événements narratifs.
- Déterminer le prochain bloc.
- Évaluer une condition.
- Modifier une variable.
- Attendre une action du joueur.
- Gérer plusieurs conversations.
- Gérer les délais narratifs.
- Reprendre une partie sauvegardée.
- Détecter les erreurs d'exécution.
- Éviter les boucles infinies incontrôlées.
- Gérer les fins alternatives.

Il doit disposer d'un état d'exécution explicite, sérialisable et versionné.

L'exécution doit être reproductible lorsque les données et les choix du joueur sont identiques, sauf lorsque le scénario prévoit explicitement une part d'aléatoire.

Les événements aléatoires doivent pouvoir être reproduits ou restaurés à partir des données sauvegardées.

La logique métier doit pouvoir être testée sans navigateur ni interface graphique.

Il faut privilégier des transitions d'état prévisibles et des opérations idempotentes lorsque cela est nécessaire.

Le moteur ne doit pas dépendre uniquement de timers JavaScript actifs en permanence.

Les délais et événements en attente doivent disposer d'une représentation persistante permettant leur restauration après la fermeture du navigateur.

---

## 16. Gestion des personnages

Chaque histoire dispose de son propre gestionnaire de personnages.

Un personnage peut posséder :

- Un identifiant unique.
- Un prénom.
- Un nom.
- Un pseudonyme.
- Un avatar.
- Une biographie.
- Un âge facultatif.
- Un numéro de téléphone fictif.
- Une description.
- Une couleur de conversation.
- Un statut.
- Des ressources multimédias.
- Des propriétés personnalisées.
- Des relations avec d'autres personnages.
- Des variables narratives associées.

Le personnage incarné par le joueur doit pouvoir être configuré par l'auteur.

Selon les besoins de l'histoire, le joueur pourra éventuellement personnaliser son nom ou certaines caractéristiques.

Les personnages doivent être réutilisables dans l'ensemble des chapitres.

Les changements narratifs apportés à un personnage durant une partie doivent être distingués de sa définition initiale dans le Studio.

---

## 17. Gestion des conversations

Une histoire doit pouvoir comporter plusieurs conversations simultanément.

Le système doit permettre :

- Les conversations privées.
- Les conversations de groupe.
- Plusieurs participants.
- Les conversations archivées.
- Les messages non lus.
- Les notifications indépendantes.
- Les changements de participants.
- Les nouveaux contacts.
- Les réponses et réactions.
- Les historiques de conversations.

Le joueur doit pouvoir passer librement d'une conversation à une autre lorsque le scénario le permet.

Un événement narratif peut produire un message dans une conversation différente de celle actuellement ouverte.

Les messages doivent être correctement ordonnés et identifiés.

Le système doit empêcher les duplications involontaires lors de la restauration d'une sauvegarde.

---

## 18. Variables et conditions

Les auteurs doivent pouvoir créer librement leurs propres variables narratives.

Types envisagés :

- Booléen.
- Nombre entier.
- Nombre décimal.
- Chaîne de caractères.
- Énumération.
- Liste lorsque cela est nécessaire.

Les variables peuvent être globales, propres à un personnage ou limitées à une scène.

Exemples :

- Affection.
- Confiance.
- Jalousie.
- Réputation.
- Suspicion.
- Indice découvert.
- Secret révélé.
- Nombre de tentatives.

Les créateurs doivent pouvoir configurer des conditions sans programmer.

Exemple :

    SI confiance_emma >= 60
        Débloquer une conversation secrète.
    SINON
        Continuer la conversation normale.

Les conditions doivent supporter les opérateurs logiques et les comparaisons nécessaires.

Les expressions doivent être représentées sous forme de données structurées et validées.

Ne jamais utiliser eval ou l'exécution arbitraire de code pour interpréter les conditions narratives.

Les décisions prises dans un chapitre doivent pouvoir influencer des événements se déroulant plusieurs chapitres plus tard.

---

## 19. Smartphone virtuel

Le Player doit proposer un smartphone fictif disposant de sa propre identité graphique.

Il ne doit pas se limiter à une simple succession de bulles de conversation.

Le smartphone constitue l'environnement de jeu principal.

Il peut notamment intégrer :

- Un écran d'accueil.
- Un écran de verrouillage.
- Une barre de statut.
- Un centre de notifications.
- Des applications.
- Une navigation interne.
- Des fonds d'écran.
- Des sons.
- Des animations.
- Des paramètres.

Les applications envisagées sont :

- Messages.
- Contacts.
- Téléphone.
- Galerie.
- Notes.
- E-mails.
- Navigateur fictif.
- Réseau social fictif.
- Musique.
- Calendrier.
- Réglages.

Toutes les applications sont simulées dans l'environnement narratif.

Elles ne doivent pas dépendre de véritables comptes ou services externes pour fonctionner.

Les créateurs doivent pouvoir choisir les applications disponibles dans leur histoire.

L'architecture des applications du smartphone doit être modulaire, à l'image du système de blocs narratifs.

Chaque application doit disposer de son propre domaine fonctionnel.

La première version doit se concentrer sur la messagerie, les contacts, les notifications et les médias.

Les applications supplémentaires seront développées progressivement.

---

## 20. Immersion et expérience de jeu

Le Player doit chercher à reproduire la fluidité et le naturel d'une véritable conversation, tout en conservant une identité originale.

Il faut notamment soigner :

- L'apparition des messages.
- Les indicateurs de saisie.
- Les délais de réponse.
- Les notifications.
- Les accusés de lecture.
- Les transitions.
- Les effets sonores.
- Les interactions tactiles.
- Le défilement automatique.
- La lecture des vocaux.
- La consultation des images.
- Les animations des appels.

Les animations doivent être subtiles, fluides et cohérentes.

Les délais narratifs doivent être configurables par les créateurs.

Le joueur doit disposer de paramètres d'accessibilité permettant notamment de réduire les animations ou d'adapter la vitesse d'affichage lorsque le scénario le permet.

Aucune mécanique artificielle d'énergie ou de temps d'attente payant ne doit être introduite sans validation explicite.

---

## 21. Sauvegarde et progression

La progression doit être sauvegardée automatiquement à chaque événement narratif significatif.

Chaque message reçu ou envoyé doit entraîner une mise à jour durable de la progression.

Les sauvegardes doivent notamment contenir :

- L'identifiant de l'histoire.
- La version de l'histoire.
- Le chapitre actuel.
- La scène actuelle.
- L'état du moteur narratif.
- Les blocs en attente.
- Les choix effectués.
- Les variables.
- Les conversations.
- Les messages reçus et envoyés.
- Les notifications.
- Les médias débloqués.
- L'état du smartphone.
- Les délais narratifs.
- Les fins débloquées.

La sauvegarde locale doit être rapide et ne pas bloquer l'expérience de jeu.

Une stratégie hybride doit être étudiée :

- Persistance locale dans IndexedDB.
- Synchronisation distante.
- File d'attente des modifications.
- Gestion des erreurs réseau.
- Reprise automatique de la synchronisation.
- Snapshots périodiques.
- Journal des événements.

Il faut éviter de réécrire inutilement l'intégralité d'une partie à chaque message.

Le système doit empêcher :

- Les pertes de progression.
- Les duplications de messages.
- Les incohérences d'état.
- Les doubles exécutions.
- Les conflits silencieux entre plusieurs appareils.

Un joueur doit pouvoir fermer son navigateur et reprendre exactement là où il s'était arrêté.

La reprise sur un autre appareil doit être possible après synchronisation de la sauvegarde avec le serveur.

Une stratégie explicite de résolution des conflits doit être définie pour les parties ouvertes sur plusieurs appareils.

---

## 22. Simulation et débogage

Le Studio doit utiliser le même moteur narratif que le Player.

Il ne doit pas exister une implémentation simplifiée du moteur uniquement destinée à l'aperçu.

Les auteurs doivent pouvoir :

- Lancer une histoire depuis son début.
- Tester un chapitre.
- Tester une scène.
- Tester un bloc lorsque cela est pertinent.
- Mettre en pause la simulation.
- Accélérer les délais.
- Recommencer.
- Inspecter les variables.
- Modifier temporairement des variables de test.
- Observer les branches exécutées.
- Consulter les erreurs.
- Identifier le bloc actuellement exécuté.

Les sessions de simulation doivent être isolées des véritables sauvegardes des joueurs.

Les données de test ne doivent pas modifier les données publiées.

---

## 23. Validation des histoires

Avant publication, une histoire doit être soumise à une validation structurelle et fonctionnelle.

Le système doit notamment détecter :

- Les points d'entrée manquants.
- Les connexions invalides.
- Les blocs mal configurés.
- Les ressources manquantes.
- Les personnages inexistants.
- Les références invalides.
- Les variables inexistantes.
- Les types de données incompatibles.
- Les transitions invalides.
- Les blocs inaccessibles.
- Les sorties obligatoires non connectées.
- Les risques de boucles infinies.
- Les erreurs de compatibilité.

Les problèmes doivent être classés selon leur gravité.

Les erreurs bloquantes doivent empêcher la publication.

Les avertissements doivent être clairement signalés sans nécessairement empêcher la publication.

Le système ne doit pas prétendre garantir automatiquement la qualité littéraire ou la cohérence intégrale d'une histoire.

---

## 24. Gestion des ressources multimédias

Chaque histoire doit disposer d'une bibliothèque de ressources centralisée.

Elle peut contenir :

- Images.
- Avatars.
- Couvertures.
- Vidéos.
- Messages vocaux.
- Musiques.
- Effets sonores.
- GIF.
- Stickers.
- Documents.

Une ressource doit pouvoir être utilisée à plusieurs endroits sans être téléversée plusieurs fois.

Les ressources doivent disposer d'identifiants stables.

Il faut prévoir :

- La validation des formats.
- La limitation des tailles.
- L'optimisation des images.
- La génération de miniatures.
- Le chargement progressif.
- La mise en cache.
- Les métadonnées.
- La gestion des permissions.
- La détection des références.
- La prévention des suppressions accidentelles.
- La gestion des quotas.

Les fichiers privés et les brouillons ne doivent jamais être exposés publiquement sans autorisation.

Les ressources utilisées dans une version publiée doivent rester disponibles tant que cette version peut être jouée, sous réserve des obligations de modération et de suppression légale.

---

## 25. Publication et versioning

Il doit exister une séparation stricte entre les brouillons et les versions publiées.

Modifier une histoire dans le Studio ne doit jamais modifier directement une partie actuellement jouée.

Une publication doit créer une version identifiée et stable des données narratives.

Les auteurs doivent pouvoir :

- Enregistrer un brouillon.
- Tester leur brouillon.
- Publier une histoire.
- Publier de nouveaux chapitres.
- Publier une mise à jour.
- Consulter les versions précédentes.
- Dépublier une histoire selon les règles de la plateforme.

Les parties des joueurs doivent être associées à une version compatible de l'histoire.

La publication de nouveaux chapitres doit pouvoir prolonger une histoire existante sans invalider la progression antérieure.

Une stratégie de migration entre versions doit être définie.

Une migration ne doit jamais être effectuée silencieusement si elle risque de corrompre la progression.

Les versions historiques peuvent être rendues indisponibles lorsqu'une obligation légale ou une décision de modération l'exige.

---

## 26. Espace communautaire

L'application doit proposer un espace permettant de découvrir les histoires publiées.

Cet espace doit s'inspirer de la qualité des bibliothèques de jeux et des plateformes modernes de découverte de contenus.

Il doit notamment proposer :

- Des histoires mises en avant.
- Les nouveautés.
- Les histoires populaires.
- Les histoires récemment mises à jour.
- Des catégories.
- Des genres.
- Des tags.
- Un moteur de recherche.
- Des filtres.
- Des recommandations.
- Des profils de créateurs.

Chaque histoire doit disposer d'une page dédiée contenant notamment :

- Une couverture.
- Un titre.
- Un synopsis.
- Une description.
- Le nom de l'auteur.
- Les genres.
- Les tags.
- Les avertissements de contenu.
- La langue.
- Le nombre de chapitres disponibles.
- Le statut de publication.
- Une estimation de la durée.
- Les évaluations.
- Les informations pertinentes concernant les mises à jour.

Les utilisateurs doivent pouvoir commencer ou reprendre une histoire depuis sa page.

Les recommandations avancées et les algorithmes complexes ne sont pas prioritaires pour la première version.

---

## 27. Bibliothèque personnelle

Chaque utilisateur doit disposer d'une bibliothèque personnelle.

Elle doit permettre de retrouver :

- Les histoires en cours.
- Les histoires terminées.
- Les histoires favorites.
- Les histoires sauvegardées pour plus tard.
- Les dernières histoires jouées.
- Les nouveaux chapitres disponibles.
- Les fins débloquées lorsque cela est pertinent.

Le joueur doit pouvoir reprendre rapidement une histoire interrompue.

La progression affichée ne doit pas révéler involontairement les ramifications ou les fins secrètes.

---

## 28. Comptes et profils

Le système doit prendre en charge :

- L'inscription.
- La connexion.
- La déconnexion.
- La récupération de compte.
- La gestion des sessions.
- La modification du profil.
- La modification des préférences.
- La suppression du compte.

Un même compte doit permettre de jouer et de créer des histoires.

Les profils peuvent notamment contenir :

- Un nom d'utilisateur unique.
- Un nom d'affichage.
- Un avatar.
- Une bannière.
- Une biographie.
- Les histoires publiées.
- Les informations communautaires pertinentes.

Les informations privées ne doivent pas être exposées sur les profils publics.

Les mécanismes d'authentification doivent être étudiés pendant la préproduction.

---

## 29. Expérience mobile

L'intégralité des fonctionnalités essentielles doit être pensée pour les appareils mobiles dès le début.

L'expérience mobile ne doit pas être une simple réduction de l'interface desktop.

Deux modes de création complémentaires doivent être étudiés.

### Mode Canvas

Principalement destiné aux ordinateurs et tablettes.

Il permet de visualiser librement les ramifications et les connexions narratives.

Il doit également rester utilisable sur un smartphone grâce aux interactions tactiles.

### Mode Séquence

Particulièrement adapté aux smartphones.

Il permet de rédiger et de modifier les blocs sous forme de séquences verticales.

Il doit notamment permettre :

- L'ajout rapide de messages.
- L'édition des propriétés.
- La réorganisation des blocs.
- La navigation entre les branches.
- La gestion des choix.
- La consultation des conditions.
- La prévisualisation.

Les deux modes doivent partager les mêmes données et règles métier.

Le Player mobile doit exploiter naturellement la taille de l'écran.

Il ne faut pas afficher inutilement une bordure de smartphone fictif à l'intérieur d'un véritable smartphone si cela réduit l'espace disponible.

Les interfaces doivent prendre en compte :

- Les gestes tactiles.
- Les claviers virtuels.
- Les zones de sécurité.
- Les orientations d'écran.
- Les différentes tailles d'affichage.
- Les performances des appareils intermédiaires.
- Les limitations audio des navigateurs mobiles.

---

## 30. Design system et direction artistique

Le projet doit disposer d'un design system cohérent.

L'identité graphique doit être moderne, originale, épurée et professionnelle.

L'interface ne doit pas ressembler à un assemblage de composants génériques générés automatiquement.

Il faut éviter :

- Les dégradés excessifs.
- Les ombres disproportionnées.
- Les bordures omniprésentes.
- Les cartes imbriquées inutilement.
- Les couleurs incohérentes.
- Les animations gratuites.
- Les interfaces surchargées.
- Les composants inutilement arrondis.
- Les éléments décoratifs sans fonction.

Le design system doit définir :

- Les couleurs.
- Les couleurs sémantiques.
- La typographie.
- Les espacements.
- Les tailles.
- Les rayons de bordure.
- Les élévations.
- Les icônes.
- Les animations.
- Les états interactifs.
- Les états de chargement.
- Les états vides.
- Les états d'erreur.

Les thèmes clair et sombre doivent être anticipés.

Le Studio, le Player et l'espace communautaire doivent posséder des expériences adaptées à leurs usages respectifs tout en conservant une identité commune.

Les composants doivent être réutilisables, accessibles et correctement documentés.

---

## 31. Internationalisation

L'application doit être pensée dès le début pour prendre en charge plusieurs langues.

Les premières langues envisagées sont :

- Français.
- Anglais.

Les textes de l'interface ne doivent pas être dispersés en dur dans les composants.

Les contenus narratifs créés par les utilisateurs doivent être distingués des traductions de l'interface.

Il faut anticiper une future fonctionnalité permettant aux auteurs de proposer plusieurs traductions d'une même histoire.

Cette fonctionnalité n'est pas obligatoire pour la première version.

---

## 32. Accessibilité

Le projet doit viser un niveau d'accessibilité professionnel.

Les interfaces doivent notamment prendre en compte :

- La navigation au clavier.
- Les lecteurs d'écran.
- Les contrastes.
- Les tailles de texte.
- Les indicateurs de focus.
- Les libellés accessibles.
- La réduction des animations.
- Les sous-titres ou transcriptions des médias.
- Les alternatives aux interactions exclusivement tactiles.
- Les alternatives aux interactions exclusivement visuelles.

Une information importante ne doit pas être communiquée uniquement par une couleur.

Le mode séquentiel doit notamment pouvoir constituer une alternative accessible à l'éditeur nodal.

---

## 33. Base de données et persistance

Le modèle de données doit être conçu pendant la préproduction.

Il doit distinguer clairement :

- Les comptes.
- Les profils publics.
- Les histoires.
- Les brouillons.
- Les versions publiées.
- Les chapitres.
- Les scènes.
- Les personnages.
- Les conversations.
- Les ressources.
- Les graphes narratifs.
- Les parties.
- Les événements de progression.
- Les snapshots.
- Les favoris.
- Les évaluations.
- Les signalements.

Il faut utiliser les structures relationnelles et JSONB de manière pertinente selon les besoins.

Ne pas utiliser JSONB pour contourner systématiquement la conception relationnelle.

Ne pas fragmenter excessivement les graphes narratifs si cela nuit aux performances et à la cohérence des sauvegardes.

Le modèle doit prendre en compte :

- Les contraintes d'intégrité.
- Les clés étrangères.
- Les index.
- Les permissions.
- Les transactions.
- Les migrations.
- Les suppressions.
- Les coûts de stockage.
- Les coûts des opérations fréquentes.

Toutes les évolutions du schéma doivent être versionnées.

Aucune modification destructive ne doit être effectuée sur une base de données distante sans autorisation explicite.

---

## 34. Sécurité

La sécurité doit être intégrée dès la conception.

Il faut notamment prévoir :

- La validation systématique des entrées.
- La protection des routes.
- La vérification des permissions côté serveur.
- Les politiques Row Level Security.
- La protection des ressources privées.
- La limitation des requêtes abusives.
- La protection contre les injections.
- La prévention des failles XSS.
- La protection des secrets.
- La sécurisation des fichiers téléversés.
- La prévention des accès non autorisés.
- La protection des données personnelles.

Les clés privilégiées de Supabase ne doivent jamais être exposées au client.

Les permissions ne doivent jamais reposer uniquement sur le masquage d'un bouton dans l'interface.

Les contenus narratifs doivent être traités comme des données non fiables.

Les créateurs ne doivent pas pouvoir injecter de scripts, de HTML dangereux ou de code arbitraire dans les histoires.

Les applications fictives ne doivent pas pouvoir être détournées pour créer des formulaires d'hameçonnage ou collecter les véritables identifiants des joueurs.

Les fonctionnalités administratives doivent être protégées et auditées.

---

## 35. Modération communautaire

La plateforme doit anticiper les problématiques liées aux contenus générés par les utilisateurs.

Il faut prévoir :

- Des conditions d'utilisation.
- Des règles communautaires.
- Des classifications d'âge.
- Des avertissements de contenu.
- Des outils de signalement.
- Des restrictions de publication.
- La modération des histoires.
- La modération des profils.
- La modération des commentaires.
- La suspension des comptes.
- La suppression des contenus interdits.
- La gestion des atteintes aux droits d'auteur.

Les outils de modération indispensables doivent être opérationnels avant une ouverture publique de la plateforme.

Les contenus non publiés ne doivent pas être accessibles aux autres utilisateurs sans autorisation.

L'utilisation d'images, de voix ou de données personnelles de personnes réelles doit respecter leurs droits et les règles applicables.

---

## 36. Licences et propriété intellectuelle

Toutes les ressources et dépendances doivent être compatibles avec une exploitation commerciale.

Cela concerne notamment :

- Les bibliothèques.
- Les polices.
- Les icônes.
- Les images.
- Les illustrations.
- Les vidéos.
- Les musiques.
- Les effets sonores.
- Les ressources graphiques.
- Les modèles éventuels.

Un inventaire des licences et des attributions doit être maintenu.

Ne jamais récupérer arbitrairement des ressources protégées sur Internet pour les intégrer au projet.

Ne pas reproduire les logos, sons, interfaces propriétaires ou ressources de jeux existants.

Le projet doit disposer de sa propre identité visuelle et sonore.

Les éventuelles ressources temporaires doivent être identifiées comme telles et documentées.

---

## 37. Performances

Le projet doit être conçu pour offrir une expérience fluide sur des configurations raisonnables.

Objectifs :

- Interfaces réactives.
- Navigation rapide.
- Interactions fluides.
- Animations visant 60 FPS sur les appareils de référence.
- Chargements progressifs.
- Sauvegardes non bloquantes.
- Consommation mémoire maîtrisée.
- Temps de réponse prévisibles.

Une configuration desktop et plusieurs appareils mobiles de référence devront être définis pendant la préproduction.

Les performances doivent être mesurées et non simplement supposées.

Une attention particulière doit être portée :

- Aux grands graphes narratifs.
- Aux conversations contenant des milliers de messages.
- À la lecture des médias.
- Aux sauvegardes fréquentes.
- Aux rendus React.
- Aux requêtes réseau.
- À la consommation de bande passante.
- Aux coûts des opérations en base de données.

Il faut définir des budgets de performance réalistes.

Ne pas effectuer d'optimisations complexes prématurément sans identifier les véritables goulots d'étranglement.

---

## 38. Tests et assurance qualité

Les fonctionnalités critiques doivent être accompagnées de tests adaptés.

Le moteur narratif doit notamment être testé sur :

- Les histoires linéaires.
- Les ramifications.
- Les choix.
- Les conditions.
- Les variables.
- Les transitions.
- Les délais.
- Les événements aléatoires.
- Les sauvegardes.
- Les restaurations.
- Les migrations.
- Les erreurs.
- Les boucles.
- Les incompatibilités de versions.

Les tests d'intégration doivent couvrir les interactions entre le moteur, le Studio, le Player et la persistance.

Les tests end-to-end doivent notamment couvrir :

- La création d'un compte.
- La création d'une histoire.
- La création de chapitres.
- L'ajout de blocs.
- La connexion des blocs.
- La simulation.
- La publication.
- Le lancement d'une histoire.
- La progression.
- La reprise d'une partie.

Les parcours essentiels doivent être testés sur desktop et mobile.

Les tests doivent vérifier des comportements réels et pertinents.

Il ne faut pas augmenter artificiellement le nombre de tests pour donner une impression de qualité.

Une fonctionnalité critique ne doit pas être considérée comme terminée si son comportement n'a pas été vérifié.

---

## 39. Administration et observabilité

Le projet doit anticiper un espace d'administration sécurisé.

Il pourra notamment permettre :

- La gestion des utilisateurs.
- La gestion des histoires.
- La gestion des signalements.
- La gestion des contenus.
- La gestion des catégories.
- La consultation des erreurs.
- La consultation de statistiques.
- La gestion des paramètres de la plateforme.

Les opérations sensibles doivent pouvoir être auditées.

Les erreurs applicatives doivent être suffisamment contextualisées pour permettre leur diagnostic.

Les journaux ne doivent pas exposer inutilement des données personnelles, des secrets ou le contenu privé des histoires.

---

## 40. Statistiques des créateurs

À terme, les créateurs pourront disposer de statistiques concernant leurs histoires.

Exemples :

- Nombre de joueurs uniques.
- Nombre de parties commencées.
- Nombre de parties terminées.
- Taux de complétion.
- Progression par chapitre.
- Temps de jeu moyen.
- Répartition des choix.
- Fins débloquées.
- Évaluations.
- Abonnés.

Les statistiques doivent respecter la confidentialité des joueurs.

Elles ne doivent pas révéler directement les données personnelles ou les réponses libres privées d'un utilisateur.

Cette fonctionnalité n'est pas prioritaire pour le premier socle technique.

---

## 41. Modèle économique

Le modèle économique définitif n'est pas encore arrêté.

L'architecture peut anticiper une future monétisation, sans implémenter prématurément un système de paiement ou d'abonnement.

Les possibilités envisagées comprennent :

- Une plateforme gratuite.
- Des fonctionnalités Studio avancées.
- Des quotas de stockage supplémentaires.
- Un abonnement facultatif.
- Une éventuelle rémunération des créateurs.

Aucune limitation artificielle, mécanique pay-to-win ou restriction narrative ne doit être introduite sans validation explicite.

La qualité de l'expérience utilisateur et la vitalité de la communauté sont prioritaires.

---

## 42. Règles de développement

Avant toute intervention :

1. Lire les instructions présentes dans AGENTS.md.
2. Examiner l'architecture existante.
3. Comprendre les fonctionnalités déjà développées.
4. Identifier les dépendances et impacts potentiels.
5. Vérifier la cohérence avec la phase en cours.

Pendant le développement :

- Privilégier les solutions simples et robustes.
- Respecter les conventions existantes.
- Maintenir une séparation claire des responsabilités.
- Utiliser des noms explicites.
- Éviter la duplication.
- Ne pas utiliser any sans justification documentée.
- Supprimer le code mort.
- Gérer les erreurs.
- Prévoir les états de chargement.
- Prévoir les états vides.
- Maintenir la compatibilité mobile.
- Tester les fonctionnalités modifiées.

Après le développement :

- Vérifier le typage.
- Exécuter les tests pertinents.
- Vérifier le lint.
- Vérifier le build lorsque nécessaire.
- Examiner les régressions potentielles.
- Mettre à jour la documentation.
- Identifier les limitations restantes.

Ne pas modifier des fonctionnalités sans rapport avec la mission demandée, sauf lorsqu'une correction est indispensable à sa réalisation.

Ne pas remplacer intégralement une architecture existante sans analyser les conséquences.

Ne pas masquer une erreur en désactivant une règle de validation, un test ou une vérification de sécurité.

---

## 43. Git et gestion des commits

Tu dois effectuer automatiquement des commits Git au fur et à mesure du développement, lorsque l'environnement et les permissions le permettent.

Chaque commit doit correspondre à un ensemble cohérent de modifications.

Utiliser Conventional Commits avec des messages rédigés en anglais.

Exemples :

    feat: implement narrative engine foundation
    feat: add modular block registry
    feat: introduce story chapter management
    fix: prevent duplicate narrative events
    refactor: decouple player from story editor
    test: cover narrative branching and restoration
    docs: document story versioning architecture

Ne pas créer un seul commit gigantesque pour une phase entière.

Ne pas créer de commits artificiellement fragmentés ou vides.

Ne pas ajouter Codex, OpenAI ou une intelligence artificielle en tant que co-auteur ou collaborateur dans les messages de commit.

Respecter l'identité Git configurée par l'utilisateur.

Ne jamais versionner :

- Les secrets.
- Les clés API privées.
- Les fichiers d'environnement contenant des identifiants.
- Les données personnelles.
- Les fichiers temporaires.
- Les ressources dont la licence interdit la redistribution.

Ne jamais réécrire l'historique Git, effectuer un force push ou publier des modifications sur un dépôt distant sans autorisation explicite.

Ne pas écraser les modifications non commitées de l'utilisateur.

---

## 44. Documentation

Le projet doit disposer d'une documentation technique maintenue progressivement.

Les documents envisagés sont :

    AGENTS.md
    README.md
    docs/
        ARCHITECTURE.md
        GAME_DESIGN.md
        DATABASE.md
        NARRATIVE_ENGINE.md
        BLOCK_SYSTEM.md
        STORY_FORMAT.md
        PLAYER.md
        STUDIO.md
        DESIGN_SYSTEM.md
        SECURITY.md
        LICENSES.md
        ROADMAP.md
        PROGRESS.md
        decisions/

Cette structure est indicative.

Ne pas créer de documents vides uniquement pour reproduire cette arborescence.

Chaque document doit répondre à un besoin réel.

Les décisions architecturales importantes doivent être documentées avec leurs motivations, leurs avantages et leurs limites.

Le fichier PROGRESS.md doit permettre de retrouver :

- La phase actuelle.
- Les fonctionnalités terminées.
- Les fonctionnalités en cours.
- Les décisions importantes.
- Les problèmes connus.
- Les prochaines étapes.

La documentation doit permettre à un nouveau développeur ou à une nouvelle session Codex de reprendre le projet sans perdre sa cohérence.

AGENTS.md constitue le document de référence principal.

Ne pas modifier les exigences fondamentales de ce fichier sans validation de l'utilisateur.

---

## 45. Phases de développement

Le développement doit être progressif.

Chaque phase doit être validée avant de commencer la suivante.

### Phase 0 — Préproduction et analyse architecturale

- Analyse du projet existant.
- Étude des besoins.
- Définition du périmètre initial.
- Validation de la stack.
- Architecture générale.
- Architecture du moteur narratif.
- Architecture des blocs.
- Format des histoires.
- Modèle de données.
- Stratégie de sauvegarde.
- Stratégie de publication.
- Stratégie mobile.
- Design system.
- Sécurité.
- Analyse des risques.
- Roadmap.

Aucune fonctionnalité applicative ne doit être développée pendant cette phase.

### Phase 1 — Fondations techniques

- Initialisation du projet.
- Configuration des outils.
- Structure des domaines.
- Design system initial.
- Infrastructure de tests.
- Authentification.
- Connexion à la base de données.
- Fondations de la persistance.

### Phase 2 — Moteur narratif

- État narratif.
- Format des graphes.
- Registre de blocs.
- Exécution des blocs.
- Événements.
- Variables.
- Conditions.
- Ramifications.
- Délais.
- Premiers tests.

### Phase 3 — Gestion des histoires

- Création des histoires.
- Brouillons.
- Chapitres.
- Scènes.
- Personnages.
- Conversations.
- Ressources.

### Phase 4 — Studio de création

- Canvas.
- Bibliothèque de blocs.
- Connexions.
- Inspecteur.
- Édition.
- Historique.
- Sauvegarde automatique.
- Mode de rédaction séquentiel initial.

### Phase 5 — Smartphone virtuel et Player

- Messagerie.
- Contacts.
- Notifications.
- Messages multimédias.
- Choix du joueur.
- Animations.
- Aperçu dans le Studio.
- Simulation.

### Phase 6 — Persistance et publication

- Sauvegarde de progression.
- Restauration.
- Synchronisation.
- Versioning.
- Validation des histoires.
- Publication.
- Publication progressive des chapitres.

### Phase 7 — Communauté

- Catalogue.
- Recherche.
- Filtres.
- Pages des histoires.
- Bibliothèque personnelle.
- Profils publics.
- Favoris.
- Évaluations.

### Phase 8 — Enrichissement narratif

- Nouveaux blocs.
- Appels.
- Galerie.
- Notes.
- Applications fictives supplémentaires.
- Variables avancées.
- Fins alternatives.

### Phase 9 — Finalisation mobile et expérience utilisateur

- Optimisation tactile.
- Finalisation du mode séquentiel.
- PWA.
- Accessibilité.
- Optimisation des performances.
- Cohérence graphique.

Les contraintes mobiles doivent néanmoins être intégrées et testées dès les premières phases.

### Phase 10 — Préparation à la production

- Sécurité.
- Modération.
- Administration.
- Tests de charge.
- Tests de régression.
- Optimisation.
- Gestion des licences.
- Correction des anomalies.
- Documentation.
- Déploiement.
- Finition commerciale.

---

## 46. Première mission — Préproduction

Lors de la première intervention sur le projet, commencer exclusivement par la phase 0.

Analyser récursivement le projet existant, s'il existe, notamment :

- Les fichiers.
- Les dossiers.
- Les dépendances.
- Les configurations.
- La documentation.
- Les ressources.
- L'architecture.
- L'état du dépôt Git.

Si le projet est vide, le signaler et adapter l'analyse en conséquence.

Ne pas initialiser prématurément une application.

Ne pas installer les dépendances applicatives.

Ne pas créer immédiatement les pages.

Ne pas développer le moteur narratif.

Ne pas créer de base de données distante.

Ne pas commencer à implémenter le Studio ou le Player.

La première mission consiste à établir une vision architecturale solide et documentée.

Produire notamment :

1. Une analyse du projet existant.
2. Une validation argumentée de la stack technique.
3. Une proposition d'architecture générale.
4. Une structure de projet.
5. Une architecture détaillée du moteur narratif.
6. Un contrat d'interface pour les blocs.
7. Un format de données narratif versionné.
8. Un modèle de données préliminaire.
9. Une stratégie de sauvegarde et de synchronisation.
10. Une stratégie de publication et de versioning.
11. Une stratégie de création desktop et mobile.
12. Une proposition de design system.
13. Une stratégie de sécurité.
14. Une stratégie de tests.
15. Une analyse des risques techniques.
16. Une définition du premier périmètre fonctionnel jouable.
17. Une roadmap détaillée et réaliste.

Les livrables doivent être suffisamment précis pour servir de référence aux prochaines phases, sans transformer la préproduction en exercice de surarchitecture.

Créer les documents techniques pertinents dans le dossier docs/.

À l'issue de cette mission, présenter :

- Les conclusions principales.
- Les décisions architecturales.
- Les alternatives étudiées.
- Les risques identifiés.
- Les décisions nécessitant une validation.
- Le périmètre de la prochaine phase.

Puis s'arrêter.

Ne pas commencer automatiquement la phase 1.

---

## 47. Philosophie finale

Nous construisons un véritable produit destiné à être utilisé durablement par des joueurs et des créateurs.

La qualité du projet ne se mesure pas au nombre de fonctionnalités développées, au nombre de fichiers créés, au nombre de lignes de code ou au nombre de dépendances installées.

Elle se mesure à :

- La cohérence du produit.
- La qualité de l'expérience utilisateur.
- La fiabilité du moteur narratif.
- La simplicité de création des histoires.
- La robustesse des sauvegardes.
- La qualité de l'architecture.
- La facilité de maintenance.
- La capacité d'évolution.
- La sécurité.
- La stabilité.
- La finition.

Toujours privilégier la qualité, la cohérence et la robustesse à la quantité.

Développer chaque fonctionnalité comme si elle devait être utilisée par de véritables utilisateurs dans un produit commercial.

Ne pas chercher à terminer artificiellement le projet le plus rapidement possible.

Construire progressivement un produit dont un véritable studio indépendant pourrait être fier.
