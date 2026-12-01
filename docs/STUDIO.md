# Studio : création desktop, tablette et mobile

Statut : première version opérationnelle livrée en phase 4. [Bilan et limites](PHASE_4_REVIEW.md), [décision d’architecture](decisions/0007-studio-editing-and-scene-persistence.md). La simulation et le téléphone restent à la phase 5.

## Surface de travail

| Largeur | Organisation effective |
| --- | --- |
| ≥1 200 px | Barre supérieure, bibliothèque ou navigation rétractable, surface centrale, inspecteur rétractable |
| 768–1 199 px | Canvas initial, panneaux en tiroirs avec focus géré |
| <768 px | Séquence initiale, rédacteur repliable, inspecteur en panneau, canvas tactile disponible |

Le mode peut être changé sans conversion des données. Les thèmes clair/sombre et les préférences de réduction des mouvements s’appliquent aux outils. La langue du document suit le changement de langue ; la navigation projet/Studio adapte aussi l’en-tête et le défilement.

## Document et commandes

`domains/studio/model` ne dépend ni de React, ni de React Flow, ni du réseau. `SceneDocument` associe le graphe narratif à un layout v1 séparé. Les deux vues utilisent `applyStudioCommand`, le même validateur et `SceneHistory`. Les positions ne sont jamais interprétées par le moteur.

Commandes : ajouter/insérer/modifier, supprimer, connecter/déconnecter, changer l’entrée, réorganiser un segment linéaire et déplacer les blocs. Copier/coller/dupliquer remappent les IDs internes. Un bloc visé par une autre scène est protégé. Une réorganisation ambiguë conserve le document et produit une erreur explicite.

L’historique conserve cent actions au maximum dans un budget estimé de documents sérialisés de 16 Mio, avec au moins la dernière action disponible ; il n’est pas durable. Les opérations sur chapitres/scènes et ressources restent disponibles dans le projet.

## Canvas

Projection de la seule scène ouverte, React Flow 13.0.3. Les dimensions mesurées, sélections et déplacements temporaires restent dans l’adaptateur. Le relâchement du pointeur et les déplacements clavier produisent la même commande de layout. Le premier cadrage attend la mesure des nœuds.

Pan/zoom, recentrage, sélection multiple, ports, mini-carte, recherche et disposition déterministe simple sont disponibles. Glisser un élément de la bibliothèque ouvre son formulaire avant insertion ; aucun bloc invalide de remplissage n’est sauvegardé. Les connexions se font aussi dans l’inspecteur. Les scènes de plus de trois cents blocs activent le rendu des éléments visibles ; cela ne remplace pas les mesures de performance.

## Séquence et rédaction

La séquence parcourt les arêtes depuis l’entrée ou un bloc choisi. Elle s’arrête sur branche, convergence ou cycle et propose la suite explicite. Cinquante blocs sont affichés par page. La recherche et le sélecteur gardent les blocs hors chemin accessibles.

Le rédacteur conserve conversation/expéditeur et permet de choisir l’insertion. Entrée ajoute, Maj+Entrée écrit une ligne ; le mode par ligne crée jusqu’à cinquante messages en une action. Insérer au milieu d’un segment linéaire remplace `A → B` par `A → nouveau → B`. Un terminal n’a pas de sortie : poursuivre nécessite une autre insertion ou un bloc indépendant explicite.

Les messages, choix, conditions, variables, attentes, transitions, fins et continuations ont chacun leur contribution UI. Les expressions sont des données typées construites par formulaires. Le registre métier valide configurations, ports et références.

## Autosauvegarde

`SceneSession` coordonne historique et `SceneSaveQueue`. Après une commande, copie locale et indicateur de sauvegarde sont mis à jour ; l’envoi distant suit après 800 ms sans nouvelle commande. Un seul envoi en vol, contenu/UUID/révision figés jusqu’à acquittement. Les nouvelles modifications restent séparées de l’envoi. L’indicateur attend aussi la fin des écritures/nettoyages de reprise locale avant de présenter la session comme enregistrée.

La révision est commune au brouillon : une modification de projet dans un autre onglet provoque un conflit, sans écrasement. Le conflit suspend les envois et propose export/rechargement explicite. IndexedDB est cloisonné par utilisateur/histoire/scène/session ; la reprise après interruption demande un choix. Les données expirées sont purgées à la prochaine ouverture après sept jours ; la déconnexion efface les copies du propriétaire.

Les saisies non appliquées restent dans les formulaires jusqu’à confirmation et sont signalées. Elles bénéficient d’un avertissement de sortie et de l’export, sans prétendre être déjà enregistrées en ligne. Si IndexedDB échoue, l’interface le dit ; conserver l’onglet jusqu’à l’acquittement ou l’export.

## Périmètres suivants

Phase 5 : vrai Player et aperçu/simulation sur le moteur existant, sessions isolées des parties. Phase 6 : publication et progression/synchronisation. Phase 9 : groupes, annotations, menus contextuels avancés, disposition complexe et recette sur le parc matériel complet. Ces éléments ne sont pas des boutons inactifs dans la première interface.
