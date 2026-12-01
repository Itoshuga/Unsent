# État du projet

Dernière mise à jour : 1er décembre 2026.

## Phase actuelle

**Phase 4 — Studio de création livré pour validation.** La demande de poursuivre après la gestion des histoires autorise cette phase. Le [bilan de phase 4](PHASE_4_REVIEW.md) présente le périmètre, la recette et les limites. Aucun début de Player, téléphone, simulation, publication ou communauté.

Depuis **Mes histoires**, ouvrir un projet puis **Ouvrir le Studio**, ou choisir une scène depuis **Chapitres et scènes**. Les données narratives des deux vues restent communes ; une scène vide ne reçoit aucun contenu artificiel.

## Fonctions disponibles

- Accueil original FR/EN avec le logo fourni, thèmes clair/sombre et actions adaptées à la session. Un membre retrouve ses histoires et ses préférences sans nouvelle proposition d’inscription.
- Authentification, récupération, sessions, profil et préférences. Les origines `http://localhost:3000` et `http://127.0.0.1:3000` sont prises en charge ; les retours d’e-mail conservent l’origine réelle.
- Histoires privées, métadonnées, chapitres/scènes, personnages, conversations, variables, duplication et suppression protégée. Images privées avec traitement Sharp, miniatures, droits, déduplication et reprise des opérations incomplètes.
- Studio par scène : canvas, bibliothèque des huit blocs du moteur, inspecteur, conditions par formulaires, connexions, sélection, déplacement, recherche, disposition et mini-carte. Les configurations des autres scènes ne sont pas chargées dans le canvas.
- Séquence et rédaction rapide : insertion entre deux blocs, lot de cinquante messages, navigation explicite des branches, copier/coller, duplication et historique commun aux deux vues.
- Autosauvegarde hébergée par révision, envoi idempotent, reprise locale explicite et conflit sans écrasement silencieux. Les saisies non appliquées restent signalées et exportables ; elles ne sont pas annoncées comme sauvegardées.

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

Backend exclusif : **iwuzsagrzmyxnpcsapzt**. Quatre migrations appliquées : fondation des identités, gestion des brouillons, images privées et `20261201150013_studio_scene_editing.sql`. Types régénérés depuis le schéma hébergé ; plan distant sans migration en attente. Les **13 tables publiques ont la RLS activée**. Le bucket `story-images` reste privé.

L’[ADR 0007](decisions/0007-studio-editing-and-scene-persistence.md) décrit le contrat Studio. Les écritures d’auteur utilisent le JWT utilisateur, des transactions et la révision commune du brouillon. Une position seule n’écrit pas le JSON narratif. Le traitement des images reste strictement serveur ; `.env.local` est ignoré et protégé en 0600. Aucune clé privilégiée ne part au navigateur.

L’audit hébergé ne remonte aucune nouvelle issue de schéma/RLS. Seul l’avertissement Auth existant concernant la protection contre les mots de passe divulgués subsiste, fonctionnalité réservée au forfait Pro et supérieur. Aucun changement de forfait, quotas, SMTP ou confirmation des e-mails.

Le propriétaire configurera le SMTP plus tard. Le fournisseur standard limite toujours les destinataires à l’équipe ; sa délivrabilité n’est pas déclarée validée par les tests de tokens administratifs. Les corrections d’origines et la stratégie de recette hébergée figurent dans l’[ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md).

## Historique et limites

Les phases précédentes conservent leurs preuves dans [PREPRODUCTION.md](PREPRODUCTION.md), [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md), [PHASE_2_REVIEW.md](PHASE_2_REVIEW.md) et [PHASE_3_REVIEW.md](PHASE_3_REVIEW.md). Leurs mentions de tests locaux sont historiques : Docker, Supabase local et Mailpit ne font plus partie du flux actif. La [CI de transition vers le backend exclusivement hébergé](https://github.com/Itoshuga/Unsent/actions/runs/46669806348) est verte : 109 tests unitaires, trois gardes, trois suites API/Storage et 28 E2E ; aucun compte de fixture ne restait après cette recette.

Les budgets de performance sur appareils réels, la réconciliation périodique Storage, la rétention des reçus et les exigences d’exploitation commerciale restent à valider aux jalons prévus. La sélection, le viewport et l’historique graphique ne sont pas restaurés après fermeture. Les positions des copies de chapitre/scène reçoivent une disposition initiale ; la duplication d’histoire conserve les layouts. Le fichier exporté est une copie de travail ; son import n’est pas exposé. Ces limites sont détaillées dans le bilan.

## Point d’arrêt

Livrer le bilan et attendre la validation du propriétaire. **Phase 5 — Smartphone virtuel et Player : non commencée.** La [roadmap](ROADMAP.md) définit le périmètre de la prochaine phase.
