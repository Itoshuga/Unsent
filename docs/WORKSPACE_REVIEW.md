# Espace d’une histoire — 2 décembre 2026

Refonte demandée de `/[locale]/stories/[storyId]` pour rendre chaque onglet plus simple et lisible. La phase 6 reste non commencée.

## Parcours

L’espace conserve six entrées : Présentation, Chapitres et scènes, Personnages, Conversations, Variables et Paramètres. Sur ordinateur, une navigation latérale regroupe la construction du récit et ses réglages ; sur petit écran, les mêmes entrées défilent horizontalement. Le titre, les nombres réels de chapitres/scènes et les accès au Studio et au Player restent disponibles au-dessus des onglets.

La présentation sépare identité, rédaction, genres/contenu et point de départ. Les chapitres affichent des listes de scènes avec un accès direct au Studio ; renommage, duplication, déplacement et suppression restent disponibles dans des dialogues dédiés. Personnages et conversations utilisent des cartes de synthèse avec modification à la demande. Les participants de conversation conservent leurs validations métier.

L’onglet Variables affiche le nom, un type compréhensible, la portée et la valeur initiale. Un guide explique leur utilité et les cinq types. Les formulaires adaptent la saisie : Oui/Non, entier, décimal, texte ou liste de valeurs. Les identifiants internes restent gérés par le système. Les variables sont présentées par nom pour stabiliser leur lecture.

Les dialogues natifs conservent les saisies lors d’une annulation, rendent le fond inerte et replacent le focus sur le déclencheur à la fermeture. Le contenu est monté à la première ouverture pour limiter le coût initial des listes. L’ouverture et le focus du premier champ sont synchronisés avant affichage ; un focus différé pouvait interrompre une saisie rapide. La fermeture est suspendue pendant une mutation. Une erreur conserve les champs pour permettre une correction ou la récupération du texte.

Les paramètres regroupent l’expérience du téléphone, la duplication et la suppression de l’histoire. La suppression passe par un dialogue avec confirmation explicite, puis réutilise le processus existant de suppression et de nettoyage des fichiers. Les protections contre les références narratives restent actives pour les suppressions d’entités.

## Images

L’onglet Images disparaît. Couverture et avatars proposent directement un fichier, un aperçu, une description accessible et la réutilisation d’une image existante. Les informations de droits/source restent accessibles dans les détails de l’import. L’import est effectué avec l’enregistrement du formulaire concerné, en conservant ses autres saisies. Le bloc Message image du Studio propose aussi un import direct ; il conserve le choix des images déjà importées et sa légende personnalisable.

Le traitement serveur Sharp déjà présent est réutilisé sans nouvelle dépendance : décodage réel JPEG/PNG/WebP, orientation appliquée, métadonnées privées retirées, image limitée à 4096 px, WebP qualité 80/effort 5 et miniature proportionnelle de 320 px qualité 74/effort 4. Les limites existantes de 10 Mio et 32 millions de pixels restent actives, ainsi que le rejet des animations et des formats non autorisés. Le gain varie selon l’image d’origine ; aucune réduction fixe n’est promise.

Le stockage reste privé. Les fichiers déjà importés ne sont pas retraités. La déduplication et les reçus de commande permettent les réessais. Une image importée puis abandonnée reste réutilisable ; la gestion des images et de leurs droits est repliée dans les Paramètres, avec suppression protégée des ressources référencées. Les anciens liens `view=assets` redirigent vers cette gestion.

## Sauvegarde et concurrence

Un import d’image peut avancer la révision du brouillon avant l’enregistrement de sa couverture ou de son personnage. Le formulaire ne reprend cette révision qu’avec un reçu d’import appartenant à l’histoire et une empreinte inchangée de toutes les données hors ressources/révision. La commande finale reste soumise au contrôle de révision. Une modification concurrente du récit provoque donc un conflit visible ; elle n’est pas écrasée. Le formulaire et le reçu d’import sont conservés pour les réessais, y compris si la réponse d’enregistrement est interrompue.

Le Studio termine d’abord l’envoi en cours, suspend l’autosauvegarde pendant l’import puis adopte la ressource et sa révision. Son document, les modifications locales et l’historique d’annulation sont conservés. Une empreinte du document acquitté et de son contexte partagé est vérifiée avant et après l’import serveur ; un changement concurrent arrête l’envoi et préserve la copie locale. Les sauvegardes suivantes repartent de la révision adoptée.

Les panneaux, dialogues, champs typés, importeur et textes FR/EN sont séparés en composants ciblés. Aucune migration, nouvelle dépendance, modification de permissions ou configuration distante. Les brouillons et ressources continuent d’utiliser les services existants ; aucune publication ou synchronisation distante de parties n’est ajoutée.

## Vérification

Format, lint et typages application/cœur réussis ; **140 tests unitaires** et le build de production passent. Les cinq cas unitaires ajoutés couvrent l’adoption d’une image avec conservation des modifications et de l’historique, l’arrêt sur conflit, le réessai, ainsi que les empreintes des données du projet et de la scène.

Les **12 E2E ciblés Chromium, Firefox et Safari mobile** passent sur le build de production : bibliothèque, parcours auteur/Studio/Player existant, parcours des six onglets et conflit entre import et enregistrement. Les vérifications relisent les données persistées : compression WebP plus petite que le PNG synthétique, couverture et avatar associés, réutilisation d’images, import narratif direct, cinq types de variables et suppression réelle de l’histoire. Le scénario de concurrence laisse le fichier suivre son upload natif puis intercepte la commande finale avant son envoi : l’autre modification est préservée et le texte local reste dans le formulaire. Les sessions synthétiques sont révoquées et les fixtures nettoyées par les helpers existants, sans envoi d’e-mail ni utilisation des ressources du propriétaire.

Les six onglets et le dialogue de variable sont contrôlés aux largeurs **320, 375, 620, 768, 834, 1101 et 1440 px** : aucun débordement horizontal de page, dialogue dans le cadre et retour du focus après Échap. Les captures attendent un contenu visible et des images décodées ; le thème sombre persiste lors du changement de langue vers l’anglais. Aucune erreur JavaScript observée dans ces parcours.

Un essai supplémentaire du profil WebKit desktop local n’est pas validé : sur cet hôte macOS, son contrôle de clic natif signale que `html` intercepte le bouton de connexion, alors que `document.elementFromPoint` retrouve le bouton au même point. Le problème est reproduit avant d’ouvrir l’espace projet, y compris avec une échelle de pixels de 1. Aucun clic forcé ni changement applicatif ne contourne ce résultat ; une recette souris Safari desktop reste à faire dans un environnement fonctionnel. Safari mobile utilise des gestes natifs et passe les parcours.

La prévisualisation temporaire sur 3100 est arrêtée. Le serveur utilisateur sur 3000 est préservé et sa page de connexion répond HTTP 200 sur localhost et 127.0.0.1.

Captures du build de production avec données et aplats de couleur synthétiques :

- [Présentation et import direct](reviews/workspace-2026-12/overview.png)
- [Chapitres et scènes](reviews/workspace-2026-12/chapters.png)
- [Personnages](reviews/workspace-2026-12/characters.png)
- [Conversations](reviews/workspace-2026-12/conversations.png)
- [Variables sur ordinateur](reviews/workspace-2026-12/variables-1440.png)
- [Variables sur mobile](reviews/workspace-2026-12/variables-375.png)
- [Création d’une variable sur ordinateur](reviews/workspace-2026-12/variable-dialog-1440.png)
- [Création d’une variable sur mobile](reviews/workspace-2026-12/variable-dialog-375.png)
- [Paramètres et suppression](reviews/workspace-2026-12/settings.png)
- [Thème sombre en anglais](reviews/workspace-2026-12/variables-dark-en.png)
- [Thème sombre mobile en anglais](reviews/workspace-2026-12/variables-dark-en-mobile.png)
