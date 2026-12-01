# Bilan de phase 4 — Studio de création

Date : 1 décembre 2026. La demande de poursuivre après la phase 3 autorise le Studio. Le Player, le téléphone, son aperçu et la simulation restent à la phase 5. Supabase reste exclusivement hébergé sur `iwuzsagrzmyxnpcsapzt` ; aucune utilisation de Docker ou d’une base locale.

## Utilisation

Depuis **Mes histoires**, ouvrir un projet puis **Ouvrir le Studio**, ou ouvrir une scène depuis **Chapitres et scènes**. Le Studio charge la scène choisie et les ressources communes du projet. Les scènes vides restent vides jusqu’à une véritable insertion.

Le canvas permet déplacement, zoom, recentrage, sélection multiple, glisser de blocs depuis la bibliothèque, connexions par ports, déplacement de nœuds, disposition automatique et mini-carte. Les opérations de contenu passent par les commandes métier ; les coordonnées restent dans un document séparé. Les connexions disposent aussi de listes dans l’inspecteur, accessibles sans glisser.

La vue séquence suit les liens réels. Elle s’arrête aux choix, conditions, convergences et cycles ; les sorties permettent de poursuivre le chemin. Les autres blocs restent accessibles par recherche et sélecteur. L’affichage est paginé par groupes de cinquante blocs. Une insertion dans `A → B` produit `A → nouveau → B` en une seule action ; les réorganisations ambiguës sont refusées.

La rédaction rapide conserve la conversation et l’expéditeur. Entrée ajoute un message ; Maj+Entrée insère une ligne. Le mode **Un message par ligne** insère jusqu’à cinquante messages et leurs connexions en une action annulable. L’emplacement d’insertion est explicite ; après un bloc terminal, un nouveau bloc est indépendant tant qu’une insertion sur une autre sortie n’a pas été choisie.

## Édition modulaire

Huit contributions d’interface correspondent exactement aux huit types du moteur : message texte, choix, condition, affectation de variable, attente, transition de scène, fin et attente de continuation. Chacune possède son formulaire dans `src/domains/studio/ui/blocks`. Le registre métier demeure dans le cœur et ne dépend d’aucune bibliothèque graphique.

Les conditions se construisent avec des opérandes typés, variables, comparaisons et opérateurs ET/OU/NON. Aucun JSON, script ou `eval` n’est demandé au créateur. Les références et configurations passent par les validateurs du registre avant insertion ou sauvegarde. Une suppression ne peut retirer un bloc visé par une autre scène. Les changements de sortie retirent les arêtes devenues invalides, sans supprimer les blocs de leurs anciennes branches.

Copier/coller et duplication remappent les IDs des blocs, arêtes internes et adresses sélectionnées. Les arêtes externes ne sont pas copiées ; les références partagées restent soumises à validation. Le collage est limité à la même histoire et refuse les variables locales incompatibles. Un historique commun aux deux vues conserve jusqu’à cent actions, avec budget estimé de documents sérialisés de 16 Mio ; il reste propre à l’onglet et n’est pas synchronisé.

Les vérifications locales signalent l’entrée absente, les sorties manquantes, les blocs inaccessibles et les cycles. Elles ne constituent pas une validation complète de publication. Les cycles sont des avertissements, car certaines boucles narratives sont intentionnelles.

## Sauvegarde et reprise

Les commandes appliquées déclenchent une autosauvegarde après 800 ms de repos. Un seul envoi reste en vol ; son UUID, sa révision et son contenu restent identiques jusqu’à acquittement. Les nouvelles éditions attendent l’acquittement avant leur propre envoi. L’indicateur attend aussi les écritures et nettoyages IndexedDB en cours, notamment après annulation vers la version déjà sauvegardée. Un placement seul n’écrit pas le JSON narratif.

La révision globale du brouillon protège aussi contre une modification de métadonnées ou de ressources dans un autre onglet. Un conflit suspend les envois. L’utilisateur conserve sa version, peut l’exporter et décide explicitement de recharger la version en ligne. Aucun rebasage silencieux ne devine ses intentions.

IndexedDB conserve la base, le document en cours et l’envoi incertain par propriétaire/histoire/scène/session d’édition. Après rechargement, la reprise est proposée, jamais appliquée silencieusement. Les copies expirées sont purgées à la prochaine ouverture après sept jours ; la déconnexion efface celles du propriétaire et ferme les Studios concernés dans les autres onglets. Une erreur de stockage local est affichée.

Les champs d’inspecteur attendent **Appliquer**, et le texte du rédacteur attend **Ajouter le message**. Ces saisies non appliquées sont signalées ; elles ne sont pas présentées comme déjà sauvegardées. Une tentative de quitter déclenche un avertissement. L’export de scène inclut ces saisies lorsqu’elles sont présentes. Le fichier est une copie JSON de travail ; l’import de ce fichier n’est pas encore une fonctionnalité du produit.

## Données et droits

Migration `20261201150013_studio_scene_editing.sql`, appliquée et types régénérés depuis le projet hébergé. `draft_scene_layouts` utilise une clé histoire/scène et une FK avec suppression en cascade. RLS et lectures restent limitées au propriétaire ; les écritures directes des rôles publics sont révoquées.

`load_studio_scene` retourne un snapshot MVCC de la scène, des ressources communes, des titres/IDs des autres scènes/blocs et des cibles entrantes. Les configurations des autres scènes ne sont pas envoyées au canvas. `save_studio_scene` vérifie propriétaire actif, révision, intégrité structurelle et références avant de valider graphe, layout, révision et reçu dans une transaction. Le rejeu du reçu ne restaure jamais une ancienne position. La duplication d’une histoire copie ses layouts une seule fois.

Les écritures d’auteur utilisent exclusivement le JWT utilisateur ; aucune clé privilégiée n’est nécessaire au Studio. Les limites persistées restent 2 Mio pour le graphe d’une scène et 2 Mio pour son layout, dans une requête bornée à 5 Mio. Les limites de comptes, SMTP et forfait ne changent pas.

## Interface et recette

Identité végétale/graphite cohérente avec l’accueil, logo fourni, thèmes clair/sombre et mouvements réduits. Desktop : bibliothèque/scènes, surface et inspecteur rétractables. Tablette : panneaux en tiroirs pour garder la surface utile. Smartphone : séquence initiale, canvas tactile disponible, panneaux avec focus géré, rédacteur repliable et accès aux connexions par formulaires. Le chrome du site suit aussi les navigations client ; le changement de langue recharge le document pour actualiser sa langue accessible.

Validation locale : **128 tests unitaires**, trois gardes de fixtures offline, lint, format, typage strict applicatif et cœur sans DOM, build de production. Les huit formulaires de blocs sont aussi exercés contre les commandes métier réelles. Les cas ajoutés couvrent insertion, références entrantes, réorganisation, copier/coller, historique, lot de cinquante messages, parcours/disposition de mille blocs, cycles, envoi interrompu, acquittement différé et conflit. Le contrôle de 23 bundles JavaScript client ne trouve aucune des clés serveur configurées.

Trois suites API/Storage passent sur le vrai Supabase, dont les assertions Studio ajoutées à la suite brouillons : accès croisé refusé, DML direct refusé, chargement d’une seule scène, CAS concurrent avec les métadonnées, rollback, protection des destinations entrantes, layout seul, reçus et copie de layout idempotente. Le parcours d’auteur/Studio passe sur Chromium, Firefox, WebKit et WebKit mobile émulé : rédaction, propriétés, annuler/rétablir, fin, canvas visible, déplacement, rechargement, interruption puis reprise, conflit avec export et accès anonyme refusé. La [CI finale du code `05903ef`](https://github.com/Itoshuga/Unsent/actions/runs/46698047367) est verte : 128 tests unitaires, trois gardes offline, trois suites API/Storage et 28 E2E. Après CI, le contrôle SQL confirme zéro compte de fixture restant. Le suivi détaillé figure dans [PROGRESS.md](PROGRESS.md).

Les défauts observés pendant la recette ont été corrigés : dimensions React Flow conservées côté projection, cadrage après mesure, association explicite des libellés, champs de formulaire activés après hydratation et absence de réinitialisation native après un refus d’action serveur. La recette vérifie la saisie avant et après le conflit, notamment avec WebKit.

## Captures de recette

Ces captures utilisent uniquement une histoire synthétique de test ; elles ne présentent pas une histoire publiée.

![Canvas du Studio sur ordinateur](reviews/phase-4/studio-canvas.png)

![Rédaction séquentielle du Studio sur smartphone](reviews/phase-4/studio-mobile.png)

## Limites et point d’arrêt

- Les budgets 60 FPS/mobile réel de TEST_STRATEGY restent à mesurer sur le parc matériel prévu. Les tests de mille blocs vérifient la structure et les commandes, pas une certification de fluidité sur tous les appareils.
- Les positions sont conservées lors d’une copie d’histoire. Les copies de chapitre/scène de la gestion de projet obtiennent une disposition automatique initiale ; elles conservent leurs données narratives remappées.
- La sélection, le viewport et l’historique ne sont pas restaurés après fermeture. La reprise conserve les données de travail et les envois, sans simuler une session graphique complète.
- Groupes, annotations, menus contextuels avancés et disposition complexe restent l’extension Studio annoncée pour la phase 9. Aucun Dagre/ELK ou second store métier n’est ajouté.
- Publication, sauvegarde de partie, synchronisation entre appareils, téléphone et simulation ne sont pas exposés.

Arrêt à la fin de la phase 4 pour validation du propriétaire. La phase 5 nécessite une nouvelle demande explicite.
