# Studio : création desktop, tablette et mobile

Statut : proposition d’ergonomie. Les deux modes utilisent des commandes d’édition communes et le même graphe métier ; pas de conversion destructrice entre deux formats.

## Organisation selon l’espace

| Largeur disponible proposée | Organisation |
| --- | --- |
| ≥1 200 px | Barre supérieure ; navigation chapitres/scènes rétractable (~220 px), canvas ou séquence flexible, panneau contextuel (~320 px) |
| ≥1 600 px | Aperçu téléphone additionnel possible si canvas garde une largeur utile ; sinon aperçu/inspecteur dans un même panneau à onglets |
| 768–1 199 px | Une surface centrale, navigation en tiroir, inspecteur ou aperçu sur demande ; pas trois colonnes écrasées |
| <768 px | Mode séquence par défaut, barre d’actions compacte, inspecteur en écran/feuille ; canvas accessible comme vue secondaire tactile |

Ces seuils seront validés sur le contenu et le zoom texte, pas supposés universels. En mode paysage, privilégier la place d’écriture. Le clavier virtuel ne doit pas cacher l’action de confirmation ; respecter les safe areas. Les tiroirs ont un focus géré et un retour clair à la sélection.

```text
Desktop
┌──────────────── projet / scène / sauvegarde / tester ─────────────────┐
│ Navigation │ Séquence ou canvas                  │ Propriétés/Aperçu │
│ chapitres  │                                    │ selon le contexte │
│ scènes     │                                    │                   │
└────────────┴────────────────────────────────────┴───────────────────┘

Mobile
┌──── scène / sauvegarde / menu ────┐
│ message → expéditeur             │
│ message → texte éditable         │
│ branche → choisir un chemin      │
│ + insérer                        │
├── Rédiger ── Graphe ── Aperçu ───┤
└──────────────────────────────────┘
```

## Commandes communes et projection séquentielle

Commandes métier initiales : créer/renommer/dupliquer/supprimer/réordonner chapitre ou scène ; ajouter, insérer, modifier, déplacer, connecter, déconnecter, dupliquer et supprimer des blocs. Elles valident les références et produisent une mutation cohérente ainsi qu’une opération inverse pour l’historique. Copier une scène remappe ses IDs locaux et liens internes ; les références partagées aux personnages/actifs sont conservées. Les liens sortants demandent une vérification, jamais un remappage deviné.

Une séquence est une projection d’un chemin linéaire jusqu’à une jonction, un choix, une condition ou une transition. Les embranchements apparaissent comme des étapes navigables avec retour et fil du chemin ; ils ne sont pas aplatis dans un ordre arbitraire. Une convergence est indiquée. Les blocs logiques restent éditables avec des formulaires accessibles.

Ajouter un message au milieu remplace `A → B` par `A → nouveau → B` dans la même commande. Réordonner est proposé seulement sur un segment où entrées/sorties peuvent être reconnectées sans ambiguïté ; si une branche externe pointe au milieu, conserver la structure et expliquer l’opération nécessaire. Dupliquer une séquence remappe tous ses IDs ; les liens externes ne sont pas dupliqués à l’aveugle.

Entrée ajoute le message suivant selon le mode de rédaction ; Maj+Entrée insère une ligne dans le texte ; l’expéditeur peut être conservé ou changé au clavier. Une option explicite transforme la suite en choix, avec ports nommés. Le menu d’insertion offre uniquement les types réellement pris en charge.

## Canvas

React Flow reçoit une projection de la scène ouverte. Sélection, viewport et déplacements temporaires ne sont pas des événements de jeu. Mise à jour du layout au relâchement, pas une écriture distante pour chaque pixel. Les connexions invoquent les règles de ports du registre métier.

Première version : pan/zoom/recentrage, sélection simple/multiple, déplacement, connexions, suppression, duplication/copier-coller, raccourcis, annuler/rétablir, mini-carte, recherche et inspecteur. Organisation automatique simple isolée derrière une interface ; n’ajouter Dagre/ELK que si un besoin de disposition complexe le justifie, avec revue de licence. Groupes, annotations et menus contextuels complets font l’objet de l’extension Studio prévue à la roadmap ; ils ne sont pas confondus avec une logique narrative.

Sur tactile : cibles larges, déplacement séparé de l’édition de texte, zoom/pan sans capturer tous les gestes de page. Ajouter une connexion par sélection source/destination constitue l’alternative au glisser. Un menu visible propose copier/dupliquer/supprimer sur mobile. Aucun raccourci global ne capture l’écriture dans un champ.

## Inspecteur, simulation et états

Inspecteur piloté par le type : libellés lisibles, expéditeur et conversation en listes, valeur de variable typée, expression construite par formulaire, média choisi dans la bibliothèque. Montrer les propriétés essentielles puis les options avancées. Les messages d’erreur indiquent la propriété et offrent la navigation au bloc concerné.

La simulation fixe la révision testée. Elle possède pause, vitesse, redémarrage, bloc courant et onglet variables/trace/erreurs. Tester un bloc ou une scène requiert un contexte initial déclaré ; si insuffisant, demander les valeurs dans l’outil de simulation au lieu d’inventer la progression antérieure.

Chargement : squelette de navigation et état de scène sans actions prématurément actives. Vide : créer une première scène/conversation. Erreur locale : conserver la saisie et proposer de réessayer/exporter. Suppression avec références : présenter les impacts ; pas de disparition silencieuse. Autosave : indicateur distinct local/distant et accès au conflit. Fermer un panneau ne supprime pas sa sélection.

Clavier et lecteur d’écran : mode séquence de qualité égale pour toutes les opérations essentielles ; annonces d’insertion/connexion, ordre de focus prévisible et retour après dialogue. Le canvas n’est pas l’unique voie pour connecter, modifier ou réordonner.
