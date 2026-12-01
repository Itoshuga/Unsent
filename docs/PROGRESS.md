# État du projet

Dernière mise à jour : 1 décembre 2026.

## Phase actuelle

**Phase 3 — gestion des histoires livrée pour validation.** La demande de poursuivre après les problèmes de connexion autorise cette phase. Le complément demandé pendant le travail intègre le logo fourni et refond l’accueil. Aucun début de phase 4/Studio, Player, publication ou communauté.

Le [bilan de phase 3](PHASE_3_REVIEW.md) présente les fonctions, décisions, preuves et limites. Le propriétaire demande des commits/pushes progressifs directement sur `main`, branche locale suivie et branche distante par défaut confirmée. `AGENTS.md` est inchangé.

## Évolution demandée après livraison de phase 3

Le propriétaire demande désormais **Supabase hébergé exclusivement**, y compris les tests et la CI. Docker/Supabase local/Mailpit et leurs commandes sont retirés ; l’ancien `.env` local est neutralisé. Le schéma hébergé possède déjà toutes les migrations, et son diff de configuration est vide : aucun reset, transfert de compte réel ou migration supplémentaire nécessaire.

Les deux seules URL frontend demandées sont localhost:3000 et127.0.0.1:3000. Origines centralisées, retours d’e-mail/callbacks conservant le véritable Host, cookies suivant le protocole réel et imports d’images compatibles avec les deux. L’endpoint Auth JSON borné remplace le transport React du formulaire et gère une réponse HTML/interrompue avec message récupérable et conservation de l’adresse. La cause historique exacte du Runtime Error n’a pas été reproduite sur formulaire frais ; les défauts d’origines fixes sont corrigés et vérifiés. Voir [ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md).

La nouvelle recette compte 109 tests unitaires et 3 gardes offline verts, un build de production réussi, 3 suites API/Storage réussies sur le projet hébergé et les parcours Chromium réels réussis. Connexion/récupération/profil sont vérifiés sur les deux hôtes ; le parcours complet d’auteur avec image passe également depuis127. Les quatre URL de retour FR/EN sont conservées par Supabase avec leurs paramètres. Après ces contrôles, aucun compte de fixture ne reste. La [CI exclusivement hébergée](https://github.com/Itoshuga/Unsent/actions/runs/46669806348) est **verte** : 109 tests unitaires, 3 gardes offline, 3 suites API/Storage et **28 E2E** Chromium/Firefox/WebKit/mobile. Le contrôle SQL après CI confirme **zéro compte de fixture restant**. Les clés serveur sont absentes des 18 bundles JavaScript client contrôlés. Les commits 29c454d (Auth/origines) et 2e4cf24 (tests/CI hébergés) sont poussés sur main, toujours branche par défaut. Les preuves de livraison ci-dessous restent historiques. Les secrets CI sont configurés comme secret Actions chiffré et variable publique ; accès réservé à main. Aucun changement de forfait, limite Auth ou SMTP. Le Studio reste non commencé.

## Fonctions disponibles

- Accueil original FR/EN avec le logo fourni, en-tête et favicon ; composition éditoriale responsive, thèmes clair/sombre et illustration de fiction explicitement identifiée. L’identité est vérifiée côté serveur : un membre retrouve ses histoires et ses préférences, sans proposition d’inscription ; son profil reste accessible depuis Mon espace.
- Liste privée paginée des histoires, création, réouverture, métadonnées complètes, duplication et suppression. Brouillon v1 distinct du format exécutable 1.0.0 ; aucun faux contenu pour rendre une scène vide jouable.
- Gestion des chapitres/scènes : création, renommage, réorganisation, déplacement interchapitre, duplication avec remappage et suppression protégée par les références.
- Personnages enrichis et personnage joueur, conversations privées/groupes et participants, variables typées/scopées, rythme par défaut.
- Images privées JPEG/PNG/WebP : traitement Sharp réel, orientation/métadonnées, miniature, droits/attribution, référence comme couverture/avatar, déduplication et partage des fichiers entre copies du même propriétaire. Les états d’import/nettoyage incomplets sont explicites et réessayables.
- Persistance normalisée et transactions par révision ; modification des seules entités changées, snapshot de lecture cohérent, reçus idempotents. Les erreurs de conflit conservent les saisies et la révision de départ jusqu’au rechargement ; aucun écrasement silencieux.

## Backend hébergé et sécurité

L’application utilise le projet Supabase existant **iwuzsagrzmyxnpcsapzt**, à la demande du propriétaire. Les migrations `20261201130846_story_draft_management` et `20261201132124_private_story_images` sont appliquées ; le plan distant ne présente plus de migration en attente. Aucun compte réel, limite Auth, confirmation, SMTP ou forfait n’a été modifié pendant cette phase.

Lecture SQL réelle hébergée : onze tables avec RLS ; bucket `story-images` privé ; pas d’écriture directe authenticated dans story_drafts ni d’exécution authenticated de la réservation privilégiée d’image. Les types sont régénérés depuis le schéma public hébergé. Audit SQL local sans issue ; l’audit hébergé signale uniquement la protection Auth contre les mots de passe divulgués désactivée, fonction réservée au forfait Pro et supérieur. Voir [SECURITY.md](SECURITY.md).

Le client utilisateur/RLS reste utilisé pour les brouillons. Le traitement/nettoyage d’images possède désormais une clé **strictement serveur**, dans `.env.local` ignoré et permissions 0600 ; aucune clé privilégiée n’est envoyée au navigateur ni versionnée. La commande `hosted:env -- --replace --with-media-secret` configure explicitement ce besoin ; sans cette option, elle reste limitée au public. La CI reçoit désormais un secret hébergé chiffré uniquement dans son job de confiance sur main, conformément à ADR 0006.

Le propriétaire a choisi de configurer le SMTP plus tard. Le fournisseur d’e-mails standard reste limité à l’équipe jusque-là. **Aucune tentative sur son compte hébergé pendant la limitation** : les parcours d’authentification de cette phase utilisent exclusivement des comptes synthétiques locaux, nettoyés après vérification. La correction PKCE précédente reste documentée dans l’[ADR 0004](decisions/0004-hosted-supabase-development.md).

## Vérifications historiques de la livraison phase 3

Ces preuves précèdent ADR 0006 ; les commandes actives et la recette hébergée sont décrites plus haut.

- **84 tests unitaires** passent : fondations/moteur conservés, commandes de brouillon, remappages/protections, reprise avant comparaison de révision, 21 tests réels Sharp et 3 tests de panne du service d’images.
- **3 suites d’intégration** passent sur une base Supabase locale neuve : profils, transactions de brouillons et cycle de vie des images. Isolation A/B, refus des écritures directes, CAS concurrent, rollback, reçus, fichiers incomplets, Storage privé, déduplication/copie et suppression sont vérifiés.
- **20 E2E locaux** passent sur Chromium, Firefox, WebKit et mobile WebKit, couvrant fondations et parcours complet d’auteur. Les 12 parcours Auth existants passent également dans la suite CI complète : **32 E2E verts** pour ce jalon.
- Format, lint sans avertissement, typage strict applicatif et compilation métier sans DOM/Node passent ; build de production réussi dans une copie de recette isolée pour préserver le serveur du propriétaire sur le port 3000.
- Revue visuelle sur ordinateur, mobile 320/375 px et thème sombre anglais/français ; absence de débordement horizontal constatée. Navigation de gestion adaptée au petit écran, focus et contrôles natifs accessibles. Ce contrôle ne constitue pas une certification sur appareils physiques ou lecteurs d’écran.

Les jalons [1488d9c](https://github.com/Itoshuga/Unsent/actions/runs/46655946427), [15d158b — accueil](https://github.com/Itoshuga/Unsent/actions/runs/46658284789) et [56993d0 — images](https://github.com/Itoshuga/Unsent/actions/runs/46662080460) sont verts dans la CI, contrôles et intégrations. La [CI finale 544a578](https://github.com/Itoshuga/Unsent/actions/runs/46664519221) est **verte** : contrôles/audit/inventaire, 84 tests unitaires, 3 suites API/Storage et 32 E2E. Les tests de la version finale locale passent également après l’ajustement de navigation mobile.

La stack de tests locale est indépendante de la liaison hébergée : le cache distant PostgREST 17.1 n’a pas d’image Docker correspondante disponible. Une configuration locale sans ces métadonnées utilise les images officielles par défaut. Aucun changement de cible de l’application ni arrêt de son serveur ; aucun autre projet Docker n’est modifié.

## Décisions et limites

L’[ADR 0005](decisions/0005-authoring-drafts-and-private-images.md) détaille les brouillons, les transactions, le traitement privé et les formulaires. Sharp 0.35.6 devient une dépendance directe exacte, déjà présente via Next ; inventaire et licences à jour. Aucun React Flow/Zustand/Motion ou service Realtime ajouté prématurément.

Le chargement actuel matérialise le brouillon pour contrôler ses références ; le Studio devra charger les graphes par scène et les grandes collections à la demande, avec mesures de volume. Les opérations de gestion utilisent une navigation complète après succès ; aucune autosauvegarde ou coordination d’éditeur fictive n’est annoncée.

Audio/vidéo, édition des blocs/conditions, téléphone jouable, simulation UI, progression synchronisée, releases/publi et communauté restent aux phases prévues. Les reprises Storage/SQL testées nécessitent encore une réconciliation périodique d’inventaire et des sauvegardes d’objets avant ouverture commerciale ; aucun worker de réconciliation n’existe. Rétention/compaction des reçus et grandes charges restent à dimensionner. Les budgets/appareils physiques, documents juridiques et droits commerciaux du propriétaire restent à valider aux jalons de production.

Les phases 0/1 et 2 conservent leurs preuves dans [PREPRODUCTION.md](PREPRODUCTION.md), [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md) et [PHASE_2_REVIEW.md](PHASE_2_REVIEW.md). Le cœur narratif reste sous `src/core`, indépendant des écrans de gestion et de Supabase. Les jalons de phase 3 sont commités et poussés sur main : c81e980 (modèle), 1488d9c (transactions), 15d158b (accueil/logo), 56993d0 (images) et 544a578 (écrans et recette). La dernière clôture ne modifie que la documentation.

## Point d’arrêt

Livrer le bilan et attendre la validation du propriétaire. **Phase 4 — Studio de création : non commencée.** La [roadmap](ROADMAP.md) reste la référence pour le périmètre suivant.
