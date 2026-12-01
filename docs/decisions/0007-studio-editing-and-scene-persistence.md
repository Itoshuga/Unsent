# ADR 0007 — Édition du Studio et persistance par scène

Date : 1 décembre 2026. Phase 4 autorisée par la demande de poursuivre. Supabase reste exclusivement hébergé ; les jalons sont commités et poussés sur main. Le Player est réservé à la phase suivante.

## Un document d’édition partagé

Le Studio manipule le graphe narratif existant, sans logique React Flow dans le moteur. Un document de scène associe ce graphe à un layout séparé et versionné. Canvas, inspecteur et séquence utilisent les mêmes commandes pures et le même historique borné. Les formulaires valident une configuration avant insertion ; aucun message de remplissage ni bloc de fin inventé.

Les insertions linéaires préservent les connexions existantes. Une connexion conserve l’unicité bloc/port ; les références entrantes depuis une autre scène empêchent de supprimer leur cible. Le copier/coller remappe les IDs et arêtes internes, sans inventer des liens externes ; les variables locales incompatibles sont refusées. La séquence parcourt les liens réels, s’arrête aux branches/convergences/cycles et permet de naviguer dans leur suite.

## Chargement et transactions

Le chargement initial reçoit la seule scène ouverte, les définitions partagées et un manifeste de titres/IDs des autres scènes/blocs. Les configurations narratives des autres scènes ne sont pas envoyées au canvas. Le validateur de graphe utilise le registre métier et cet index. Un index de cibles entrantes protège les transitions interscènes.

Une transaction sauvegarde graphe et layout avec la révision globale du brouillon et un reçu idempotent. Une modification de layout seul ne réécrit pas le JSON narratif. Le rejeu d’une commande déjà acquittée ne remet jamais un ancien layout. Les lectures/propriétaires restent isolés par RLS ; aucune clé privilégiée n’est utilisée pour éditer.

L’autosave conserve un seul envoi en vol, avec UUID/contenu/révision figés jusqu’à acquittement. Les nouvelles éditions restent distinctes de cet envoi. Un conflit suspend les envois sans rebasage silencieux ; une copie locale et l’export permettent la récupération. L’historique et les buffers restent propres à l’utilisateur et à leur session d’édition.

## Interface et périmètre

React Flow est une projection contrôlée du graphe, avec ses propres types tenus à la frontière UI. Le mode séquence est la vue initiale sur petit écran et une alternative clavier complète. Les blocs initiaux sont les huit modules déjà exécutés par le moteur ; chacun possède sa contribution d’édition distincte. Aucune dépendance Motion, Dagre/ELK ou store global supplémentaire n’est ajoutée sans besoin.

Le premier Studio comprend édition/connexions, historique, sauvegarde automatique, navigation par scène, recherche, mini-carte, disposition simple et outils accessibles équivalents au glisser. Groupes/annotations et menus contextuels avancés restent l’extension déjà annoncée dans STUDIO.md. La validation structurelle accompagne l’édition. La simulation, son débogage et le téléphone jouable restent en phase 5 et utiliseront le moteur existant.
