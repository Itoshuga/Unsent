# Bilan de phase 3 — Gestion des histoires

Date : 1 décembre 2026. Périmètre autorisé : gestion des histoires après la phase 2, complétée par l’intégration du logo et la refonte de l’accueil demandées pendant le développement. Le Studio, le Player et la publication ne commencent pas ici.

## Comportements livrés

Un membre connecté dispose de **Mes histoires**, avec état vide réel, liste privée paginée, création, réouverture, duplication et suppression. Chaque histoire conserve un brouillon versionné, distinct d’une histoire exécutable. Les titres, synopsis, descriptions, langues, genres, tags, classification, avertissements, couverture et scène d’entrée sont modifiables. Un nouveau brouillon possède un personnage joueur et un chapitre/scène vides configurables, sans contenu narratif inventé.

Les chapitres et scènes peuvent être créés, renommés, réordonnés, dupliqués et supprimés. Une scène peut changer de chapitre. Les copies remappent leurs références internes ; les ressources globales restent partagées. Les suppressions référencées sont refusées. L’écriture des blocs appartient à la phase suivante ; aucun canvas ou faux aperçu n’est exposé.

Personnages avec biographie, téléphone fictif, couleur et avatar ; conversations privées/groupes avec participants validés ; variables typées et portées histoire/personnage/scène. Le personnage joueur et le rythme par défaut sont configurables. Les champs nécessaires sont traduits FR/EN, accessibles par libellés, et utilisables sur petit écran.

Images JPEG/PNG/WebP statiques : décodage réel, limites de 10 Mo/8192 px/32 Mpx à l’entrée, orientation normalisée, métadonnées retirées, WebP de 4096 px maximum et miniature de 320 px. Une image possède une description accessible et une déclaration de droits/source. Réutilisation par empreinte chez le même propriétaire, sans double fichier lors d’une copie. Pas d’import audio/vidéo/SVG arbitraire ni d’URL distante ; leurs traitements viendront avec leurs usages Player.

## Transactions et accès

Schéma normalisé : histoires/propriétaire, racine du brouillon/révision, chapitres, scènes/graphes, personnages, conversations/participants, variables et reçus. Une sauvegarde ne réécrit que les entités modifiées. La lecture du brouillon utilise un snapshot SQL unique. Comparaison atomique de révision et reçu de commande empêchent écrasement silencieux et double application après réponse perdue.

Les politiques RLS isolent les propriétaires. Les comptes ordinaires n’ont aucun droit d’écriture directe sur les tables ni dans le bucket traité. Les fonctions publiques d’écriture appellent des fonctions privées à privilèges bornés, avec acteur vérifié et search_path fixé. Les opérations média privilégiées sont réservées au serveur et service_role. Les droits ne reposent pas sur les métadonnées éditables du compte.

`story-images` reste privé. Les fichiers passent par une route authentifiée avec `Cache-Control: private, no-store`, sans optimiseur public. Les liaisons par histoire séparent les métadonnées du fichier immuable partagé. Une suppression ne retire jamais un objet encore utilisé dans une autre copie. Les états pending/deleting restent des opérations à reprendre, pas des succès fictifs. Les quotas techniques actuels sont 500 images par histoire, 250 Mo par histoire et 250 Mo physiques par propriétaire.

Le secret média réside uniquement dans l’environnement serveur ignoré ; les brouillons continuent à utiliser le client utilisateur et RLS. Les requêtes du client média ont un délai maximal de 20 secondes. Une annulation concurrente détectée après transfert nettoie ses chemins connus ; une réponse de finalisation perdue ne supprime pas un fichier déjà validé.

## Accueil et logo

Le logo fourni est conservé dans `public/brand/unseen.svg` et ses tracés sont repris dans `BrandMark`, en clair/sombre. Aucun renommage du projet déduit du nom du fichier. Composition éditoriale avec titre ample, italique système, aplat vert et section graphite ; le fragment de fiction est identifié comme une illustration. Aucun témoignage, chiffre de fréquentation ou catalogue inventé.

Les visiteurs ont accès à l’inscription et à la connexion. Les membres identifiés côté serveur retrouvent leurs histoires, leur profil et leurs préférences, sans invitation à se réinscrire. Une personne déconnectée n’est pas identifiée par un indicateur local supposant l’existence d’un compte.

## Recette et preuves

- **84 tests unitaires** : cœur et fondations conservés ; commandes de brouillon, remappages/protections, reprise idempotente, 21 cas de traitement réel d’image et 3 cas d’interruption du transfert/nettoyage.
- **3 suites d’intégration** sur une stack Supabase locale neuve : profils, brouillons/transactions et images/Storage. Deux comptes vérifient les accès croisés et les refus d’écriture directe ; tests CAS concurrent, rollback, reçus, fichiers incomplets, accès public interdit, déduplication et suppression réessayable.
- Audit SQL local : aucune issue. Sur le projet hébergé, aucune issue de schéma/RLS ; un avertissement Auth concerne la protection contre les mots de passe divulgués, réservée au forfait Pro et supérieur. Aucun changement de forfait ni réglage Auth dans cette phase. Typage strict applicatif et compilation du modèle métier sans DOM/Node, lint, format et build de production.
- Parcours E2E d’auteur : création/réouverture, métadonnées, conflit et saisies conservées, chapitre/scène, personnage, conversation, suppression référencée refusée, variable, import invalide puis valide, couverture, copie, suppression et accès anonyme interdit. Les 20 E2E locaux fondations/auteur passent sur Chromium, Firefox, WebKit et mobile WebKit. Revue visuelle à 320/375 px, sur ordinateur et en sombre anglais ; aucun débordement constaté. Le contrôle CI complet est consigné dans PROGRESS.

Un défaut détecté en E2E a été corrigé : un échec d’action serveur peut renvoyer une nouvelle révision dans les props React. Le formulaire conserve désormais sa commande et sa révision de départ avec ses saisies ; une erreur ne le remonte pas silencieusement. Après succès, une navigation complète charge une nouvelle base de formulaire. Le futur Studio utilisera son coordinateur d’édition, sans hériter d’une autosauvegarde fictive.

## Limites et prochaines décisions

Cette phase prépare des contenus privés ; elle ne permet pas encore de rédiger des blocs, jouer, publier, synchroniser une progression ou découvrir des créations publiques. Audio/vidéo, éditeurs d’expressions et réglages graphiques/apps avancés restent liés à leurs phases.

Le chargement de gestion matérialise encore le brouillon pour valider ses références. Les formulaires actuels visent la préparation d’un récit ; pagination/lazy loading des grandes collections et chargement des graphes par scène devront accompagner le Studio, avec mesures de volume. Le moteur reste indépendant de cette interface.

Les reprises visibles couvrent les interruptions testées. Un arrêt brutal du processus entre Storage et SQL, notamment avec annulation concurrente, nécessite une réconciliation périodique d’inventaire avant exploitation ouverte. Il n’existe pas encore de worker de réconciliation, de backup d’objets testé ni de garantie d’exploitation après sinistre. Les reçus de commande restent conservés ; rétention/compaction à dimensionner avant production.

Le SMTP reste reporté par le propriétaire ; aucune nouvelle tentative sur son compte hébergé n’est réalisée durant la limitation. Les validations d’authentification E2E utilisent exclusivement des comptes synthétiques locaux, supprimés après contrôle. Les appareils physiques, lecteurs d’écran et budgets du parc de production restent à valider.

Arrêt après cette livraison. **Phase 4 — Studio de création : non commencée, validation du propriétaire requise.**
