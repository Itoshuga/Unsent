# État du projet

Dernière mise à jour : 3 décembre 2026.

## Phase actuelle

**Phase 7 — Communauté, livrée pour validation.** La demande du 3 décembre autorise cette phase ; aucune ouverture publique ni phase 8 n’est engagée. La communauté utilise une inscription explicite en base, avec un profil volontaire et une présentation de version distincte du partage par lien. Le compte désigné par le propriétaire est autorisé séparément ; aucune adresse de compte n’est conservée dans le dépôt.

Le [bilan de phase 7](PHASE_7_REVIEW.md) et le [guide communautaire](COMMUNITY.md) décrivent catalogue/recherche/filtres, fiches, profils volontaires, présentations de releases, favoris/notes et bibliothèque paginée. Quatre migrations additives sont appliquées au backend hébergé ; 25 tables publiques sont sous RLS. Les deux RPC communautaires et leur projection sont réservées au serveur. Aucun message ou choix privé d’un lecteur n’est utilisé pour les compteurs ou l’éligibilité des notes.

Les contrôles locaux passent : format/lint/typages/build, 178 tests unitaires, trois gardes, six cas API/Storage et les parcours ciblés Chromium/Firefox/Safari mobile. Le code intègre la refonte Auth, le footer et le menu personnel commités par l’autre agent. Les six parcours compte/communauté repassent localement après cette dernière intégration. Les interfaces sont revues sur sept largeurs, en FR/EN et clair/sombre. La [CI du correctif communautaire `5c6605c`](https://github.com/Itoshuga/Unsent/actions/runs/47090006708) est **verte : 95 E2E réussis, un cas desktop non applicable au profil tactile exclu**. Le formulaire attend ses handlers avant de devenir éditable ; son scénario retient réellement les scripts pour reproduire un chargement lent. Les jalons sont poussés sur main et les modifications parallèles sont préservées.

Le contrôle après CI confirme zéro compte de recette communautaire restant, l’inscription réelle conservée et aucune migration restante. Le serveur utilisateur 3000 est préservé sur ses deux hôtes ; la recette 3400 est arrêtée et sa copie d’environnement supprimée. Les deux attentes de ressources du Studio sont ensuite alignées sur quinze secondes, sans changement fonctionnel ; quatre parcours ciblés Chromium/Safari mobile passent. **Arrêt avant phase 8**, à choisir après retour sur cette livraison.

## Phase 6 livrée

**Phase 6 — Persistance et publication, livrée pour validation.** La demande de poursuivre autorise cette phase. Le [bilan de phase 6](PHASE_6_REVIEW.md) décrit les releases figées, les parties synchronisées, les conflits explicites et la publication progressive. Le Player privé de phase 5 et la simulation restent disponibles ; aucun catalogue communautaire n’est commencé.

La phase a été réalisée dans une copie Git isolée pour préserver le Studio de l’autre agent. Ses commits `693538e`, `2225b9e` et `b2ed9de` ont été intégrés sans modification des fichiers du domaine Studio. Les jalons de phase 6 sont `d29268f` (schéma, contrats et transactions), `cdf320c` (parcours de publication et reprise), `dfbf841` (intégration du Studio) et `b9fe090` (état acquitté, conflits et récupération), poussés sur main. `AGENTS.md` est inchangé.

Depuis **Mes histoires → projet → Publication**, choisir et vérifier les chapitres puis publier une copie privée ou jouable par lien par les membres connectés. **Mes parties**, dans l’en-tête, retrouve les sauvegardes. Une partie reste liée à sa release ; l’ajout de chapitres compatibles nécessite une confirmation et conserve l’ancienne partie. La demande de poursuite du 3 décembre autorise désormais la phase 7.

La [CI de recette `6e3592f`](https://github.com/Itoshuga/Unsent/actions/runs/46901267121) est **verte** : contrôles de code, build, 157 tests unitaires, trois gardes, quatre suites API/Storage et campagne navigateur complète. Les 12 parcours locaux ciblés publication/projet/import passent également sur Chromium, Firefox et Safari mobile. La recette porte sur le Studio intégré `b2ed9de` ; son évolution parallèle ultérieure est conservée sur main. Le dernier ajustement précise le périmètre des ressources partagées dans le formulaire et le bilan ; format/lint/typages/tests/build sont repassés. Les preuves historiques des phases précédentes restent ci-dessous.

## Refonte de l’accueil après la phase 5

À la demande du propriétaire, l’accueil et son en-tête sont repensés avant toute nouvelle phase. Après un premier fonctionnement en introduction, le hero affiche désormais immédiatement le texte et les deux actions sur un overlay permanent ; la vidéo optimisée pour ordinateur/mobile tourne en boucle derrière. Les commandes de lecture, passage et relecture sont supprimées. Mouvements réduits, économie de données, erreur média, autoplay refusé et absence de JavaScript conservent un accueil utilisable.

L’en-tête propose un sélecteur de langue FR/EN et une seule icône cyclique clair → sombre → système. Le thème est sauvegardé dans les préférences IndexedDB et le cookie existants, sans effacer le réglage de mouvements réduits. Le sélecteur de langue conserve le chemin, les paramètres et l’ancre lors de son activation avec JavaScript ; les liens natifs restent utilisables sans JavaScript.

Le sélecteur est ensuite modernisé : déclencheur à dimensions fixes, menu flottant sous le bouton, codes de langues et indication active. La marge globale qui le déplaçait à l’ouverture est neutralisée. Stabilité mesurée sur huit largeurs dans Chromium/Firefox/WebKit ; 15 E2E d’accueil, format/lint/typages et build réussis.

Cet ajustement passe format/lint/typages, les 135 tests unitaires, le build et 30 E2E ciblés Chromium/Firefox/Safari mobile sur la version de production. Le header et son menu restent dans le cadre aux neuf largeurs vérifiées de 320 à 1440 px en FR/EN. Captures et détails dans le bilan ; aucune nouvelle dépendance ni évolution du backend.

Les sections expliquent simplement le jeu, le Studio et le parcours de création, avec des illustrations originales. FR/EN, clair/sombre et navigation compacte sont vérifiés. Ce jalon précédait la phase 6. Le [bilan de la refonte](HOME_REVIEW.md) rassemble décisions, captures et recette ; le logo et les médias fournis sont inventoriés dans [LICENSES.md](LICENSES.md).

Médias `0e4f415` et interface/tests `7b1474f` poussés sur main. Contrôles de code et build valides, 135 tests unitaires, trois gardes, trois suites API/Storage et 36 E2E locaux Chromium/Firefox/Safari mobile réussis. La [CI du code `7b1474f`](https://github.com/Itoshuga/Unsent/actions/runs/46851123415) est **verte**, avec **48 E2E Chromium/Firefox/WebKit desktop/mobile**. Le contrôle en lecture seule après les recettes confirme zéro compte synthétique restant. La prévisualisation temporaire est arrêtée et sa copie d’environnement supprimée ; le serveur 3000 est préservé sur ses deux hôtes. Aucun changement de dépendances, de schéma, de backend ou de configuration d’origines.

## Refonte de Mes histoires

À la demande du propriétaire, `/[locale]/stories` devient une bibliothèque de cartes avec couvertures privées, recherche par titre et tri. La création s’ouvre dans un dialogue court avec réglages avancés repliés, conservation de la saisie et retour du focus. États vide, sans résultat et chargement sont repris ; la recherche reste limitée à la page chargée et l’indique quand la bibliothèque est paginée. Les accès privés, actions serveur, curseurs et reprises de suppression sont conservés. Le [bilan de la bibliothèque](LIBRARY_REVIEW.md) décrit les décisions et la recette. Ce jalon ne modifiait pas le backend et précédait la phase 6.

Format/lint/typages, 135 tests unitaires et build passent. Les trois parcours bibliothèque Chromium/Firefox/Safari mobile sont validés sur le build de production ; le parcours auteur complet Chromium, y compris couverture privée, Studio/Player, duplication et suppression, passe aussi. Contrôle visuel sur sept largeurs de 320 à 1440 px en FR/EN et clair/sombre, sans débordement de page ou de dialogue. Les comptes de recette et leurs sessions sont nettoyés ; le serveur de développement est préservé.

## Refonte de l’espace d’une histoire

Les six onglets de `/[locale]/stories/[storyId]` ont une navigation cohérente, des synthèses lisibles et des dialogues de modification. Variables dispose d’un guide et de saisies adaptées aux cinq types. Paramètres regroupe duplication et suppression avec confirmation. L’onglet Images est retiré ; couverture, avatars et blocs image du Studio importent directement les fichiers. Sharp optimise les nouveaux imports en WebP et conserve le stockage privé. Les contrôles de révision, reçus de commande et empreintes de contenu protègent les saisies concurrentes, y compris pendant un import et l’autosauvegarde. Le [bilan de l’espace projet](WORKSPACE_REVIEW.md) détaille les choix. Aucun changement de schéma ni début de phase 6.

Format/lint/typages et build passent, ainsi que 140 tests unitaires. Les 12 parcours E2E ciblés sur Chromium, Firefox et Safari mobile valident bibliothèque, onglets, images compressées, conflits, Studio/Player et suppression. Les six onglets et les dialogues sont vérifiés sur sept largeurs de 320 à 1440 px, avec captures FR/EN et clair/sombre. Le bilan documente aussi la limite du pilote de clic WebKit desktop sur cet hôte macOS ; aucune validation souris de ce profil n’est revendiquée.

## Refonte de l’édition dans le Studio

Les blocs s’ajoutent immédiatement au double-clic, au clavier ou par dépôt sur le canvas et la séquence ; sur écran compact, une activation simple suffit. Les propriétés s’éditent directement dans le bloc avec autosauvegarde et historique groupé. Une préférence du compte choisit entre bloc, panneau droit et fenêtre dédiée. La bibliothèque est filtrable et la rédaction rapide est repliée au départ. Le [bilan du Studio](STUDIO_REVIEW.md) rassemble les parcours, les captures et les limites.

Le problème de conversation/expéditeur est traité : les sélecteurs restent stables, indiquent les prérequis manquants et proposent la création de personnages/conversations dans le Studio sans perdre le message. Les blocs inachevés sont explicitement sauvegardables mais refusés par le Player ; ports et références renseignées restent validés. Les transactions de ressources adoptent la nouvelle révision sans écraser les modifications locales et se rejouent après une réponse perdue sans doublon. L’[ADR 0009](decisions/0009-direct-block-editing.md) décrit le contrat ; aucun changement de schéma, de dépendances ou de permissions.

Format/lint/typages et build passent, avec 153 tests unitaires, trois gardes et trois suites API/Storage. Les 14 E2E ciblés Chromium/Firefox/Safari mobile sont validés ; le cas de glisser-déposer desktop est exclu du profil tactile et complété par le parcours d’ajout au toucher. La recette vérifie aussi connexions natives, positions distantes, choix d’expéditeur, historique, préférences après rechargement et protection de la route de ressources. Sept largeurs de 320 à 1440 px, les deux langues et les thèmes sont contrôlés. La limite du pilote WebKit desktop est conservée dans le bilan. Aucune phase 6 n’est commencée.

Socle `6b26cc8` et interface `693538e` committés localement, sans push ni déploiement. Prévisualisation 3100 arrêtée ; serveur utilisateur 3000 préservé et vérifié sur ses deux hôtes.

## Vérification de phase 5

135 tests unitaires et trois gardes offline passent, avec format/lint/typages et build de production. Les cas ajoutés vérifient image et restauration, variables de simulation protégées, commit avant présentation, réessai exact après panne, CAS et horloges. Les formulaires comprennent désormais neuf types de blocs, testés contre les commandes métier réelles.

La [première CI complète du Player `1cab2e4`](https://github.com/Itoshuga/Unsent/actions/runs/46842514821) est verte : contrôles, trois suites API/Storage et 28 E2E Chromium/Firefox/WebKit/mobile. Les derniers correctifs `72b8a61` gardent les deux réponses courtes visibles sur petit écran, isolent les applications dans leurs modules et empêchent les commandes dépassant la taille restaurable des reçus. La recette locale finale passe : trois suites API/Storage et les trois parcours auteur/Player Chromium, Firefox et mobile. La [CI finale du code `72b8a61`](https://github.com/Itoshuga/Unsent/actions/runs/46843720650) est **verte** : **135 tests unitaires, trois gardes offline, trois suites API/Storage et 28 E2E** Chromium/Firefox/WebKit/mobile. Le contrôle SQL après cette CI confirme **zéro compte synthétique restant**.

Le contrôle des 25 bundles client du dernier build ne trouve aucune des clés serveur configurées ; somme gzip toutes routes : 393,2 Kio, hors HTML/données. Le manifeste client Player avec bootstrap du framework totalise dix chunks et 195,2 Kio gzip, sous le budget proposé de 250 Kio. Aucun objectif de fluidité sur appareil physique n’est déclaré atteint. La prévisualisation du port 3100 est arrêtée et sa copie de secret supprimée. Le serveur utilisateur sur 3000 est préservé ; accueil et connexion répondent HTTP 200 sur localhost et 127.0.0.1. Le plan distant est à jour ; aucune migration nouvelle dans cette phase.

## Fonctions disponibles

- Publication versionnée par chapitres, accès privé ou par lien, médias épinglés et historique immuable. Parties publiées synchronisées, conflits explicites, archives/export/import et continuation additive confirmée.
- Accueil cinématographique FR/EN avec le logo et la vidéo fournis, thèmes clair/sombre, en-tête compact et actions adaptées à la session. Un membre retrouve ses histoires et ses préférences sans nouvelle proposition d’inscription.
- Authentification, récupération, sessions, profil et préférences. Les origines `http://localhost:3000` et `http://127.0.0.1:3000` sont prises en charge ; les retours d’e-mail conservent l’origine réelle.
- Histoires privées, métadonnées, chapitres/scènes, personnages, conversations, variables, duplication et suppression protégée. Images privées avec traitement Sharp, miniatures, droits, déduplication et reprise des opérations incomplètes.
- Studio par scène : canvas, bibliothèque filtrable de neuf types de blocs, édition directe ou dans l’emplacement choisi sur le compte, conditions par formulaires, connexions, sélection, déplacement, recherche, disposition et mini-carte. Les configurations des autres scènes ne sont pas chargées dans le canvas.
- Séquence et rédaction rapide : insertion entre deux blocs, lot de cinquante messages, navigation explicite des branches, copier/coller, duplication et historique commun aux deux vues.
- Autosauvegarde hébergée par révision, envoi idempotent, reprise locale explicite et conflit sans écrasement silencieux. Les propriétés des blocs sont enregistrées directement ; les fichiers en attente d’import et les lots non insérés dans la rédaction rapide restent signalés comme non appliqués.

## Vérification de phase 4

**128 tests unitaires**, trois gardes de fixtures offline, format, lint, typage strict applicatif/cœur sans DOM et build de production réussis. Les huit formulaires de blocs sont exercés contre les véritables commandes métier. Les tests de mille blocs vérifient structure et commandes, sans certifier les budgets de fluidité sur appareils physiques.

Trois suites API/Storage réussies sur le projet hébergé : isolation des propriétaires, écritures directes refusées, CAS concurrent, rollback, protection des références entrantes, sauvegarde de layout seule, reçus rejoués sans retour arrière et duplication idempotente. Aucun test ne lance Docker ou une base locale.

La [CI finale du code `05903ef`](https://github.com/Itoshuga/Unsent/actions/runs/46698047367) est **verte** : 128 tests unitaires, trois gardes offline, trois suites API/Storage et **28 E2E** Chromium/Firefox/WebKit/mobile. Les trois parcours auteur/Studio locaux Chromium, Firefox et mobile tactile passent également après le dernier correctif. Le contrôle SQL après cette CI confirme **zéro compte synthétique restant**. Les gestes mobiles utilisent le toucher natif. Le pilote souris WebKit macOS a été isolé avec une page interceptée : les événements natifs arrivent hors du viewport, malgré une cible DOM correcte. La recette locale complète de cet ancien jalon a donc été arrêtée pendant des tests anonymes ; les clics WebKit sont validés par la CI Linux. Aucune interaction n’est forcée.

La recette de production est isolée sur le port 3100 pour préserver le serveur du propriétaire sur 3000. Cette URL n’est ajoutée ni à l’environnement permanent ni aux redirections Supabase. La prévisualisation est arrêtée et sa copie de secret supprimée après recette. Le serveur utilisateur du port 3000 est préservé ; accueil et connexion répondent HTTP 200 sur ses deux hôtes. Les **23 bundles JavaScript client** contrôlés ne contiennent aucune clé serveur configurée ; leur somme compressée gzip est de **373,2 Kio**, toutes routes comprises. Cette mesure exclut HTML et données et ne remplace pas un profilage matériel.

## Git et intégration continue

Commits/pushes progressifs directement sur **main**, branche distante par défaut confirmée. Conventional Commits en anglais, identité Git configurée, sans co-auteur ajouté ni réécriture. `AGENTS.md` est inchangé.

Jalons poussés : `27d4708` (commandes communes), `051e5c2` (persistance hébergée/reprise), `802caf7` (saisies après refus), `0f86d87` (interface et recette), `5dca49f` (chrome des navigations client), `a9e313f` (petits écrans), `49c32d4` (miroirs Ubuntu officiels pour les dépendances des navigateurs CI), `ea8df6f` (clavier compact et recette tactile) et `05903ef` (attente du nettoyage local avant acquittement visuel). Les CI des jalons [5dca49f](https://github.com/Itoshuga/Unsent/actions/runs/46686604871), [ea8df6f](https://github.com/Itoshuga/Unsent/actions/runs/46696982447) et [05903ef](https://github.com/Itoshuga/Unsent/actions/runs/46698047367) sont vertes. Le commit de clôture ne modifie que la documentation et ses captures de recette.

La CI réserve les identifiants privilégiés au job de confiance sur main ; les PR n’y ont pas accès. Elle laisse les nettoyages de fixtures terminer avant le démarrage du run suivant. Les comptes synthétiques portent un UUID et un marqueur de test ; leurs sessions sont révoquées avant suppression. Aucun e-mail de test n’est envoyé.

## Backend hébergé et sécurité

Backend exclusif : **iwuzsagrzmyxnpcsapzt**. Onze migrations appliquées : les sept fondations identités/brouillons/images/Studio/publication/progression, puis les quatre migrations communautaires détaillées dans le [bilan de phase 7](PHASE_7_REVIEW.md). Types issus du schéma hébergé ; plan distant sans migration en attente. Les **25 tables publiques ont la RLS activée**. Le bucket `story-images` reste privé.

L’[ADR 0007](decisions/0007-studio-editing-and-scene-persistence.md) décrit le contrat Studio. Les écritures d’auteur utilisent le JWT utilisateur, des transactions et la révision commune du brouillon. Une position seule n’écrit pas le JSON narratif. Le traitement des images reste strictement serveur ; `.env.local` est ignoré et protégé en 0600. Aucune clé privilégiée ne part au navigateur.

L’audit hébergé ne remonte aucune nouvelle issue de schéma/RLS. Seul l’avertissement Auth existant concernant la protection contre les mots de passe divulgués subsiste. Aucun changement de forfait, quotas, SMTP ou confirmation des e-mails.

Le propriétaire configurera le SMTP plus tard. Le fournisseur standard limite toujours les destinataires à l’équipe ; sa délivrabilité n’est pas déclarée validée par les tests de tokens administratifs. Les corrections d’origines et la stratégie de recette hébergée figurent dans l’[ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md).

## Historique et limites

Les phases précédentes conservent leurs preuves dans [PREPRODUCTION.md](PREPRODUCTION.md), [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md), [PHASE_2_REVIEW.md](PHASE_2_REVIEW.md) et [PHASE_3_REVIEW.md](PHASE_3_REVIEW.md). Leurs mentions de tests locaux sont historiques : Docker, Supabase local et Mailpit ne font plus partie du flux actif. La [CI de transition vers le backend exclusivement hébergé](https://github.com/Itoshuga/Unsent/actions/runs/46669806348) est verte : 109 tests unitaires, trois gardes, trois suites API/Storage et 28 E2E ; aucun compte de fixture ne restait après cette recette.

Les budgets de performance sur appareils réels, la réconciliation périodique Storage, la rétention des reçus et les exigences d’exploitation commerciale restent à valider aux jalons prévus. La sélection, le viewport et l’historique graphique ne sont pas restaurés après fermeture. Les positions des copies de chapitre/scène reçoivent une disposition initiale ; la duplication d’histoire conserve les layouts. Le fichier exporté est une copie de travail ; son import n’est pas exposé. Ces limites sont détaillées dans le bilan.

## Point d’arrêt

**Phase 7 livrée pour validation ; arrêt avant phase 8 — Enrichissement narratif.** Le [bilan de phase 7](PHASE_7_REVIEW.md) et la [roadmap](ROADMAP.md) définissent ce qui est livré et le périmètre à choisir ensuite. Aucun nouveau bloc ou application n’est commencé automatiquement.
