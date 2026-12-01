# ADR 0002 — Moteur pur commun, événements et format indépendant

Date : 1 décembre 2026. Statut : retenu en préproduction, cœur implémenté et testé en phase 2. Coordinateur durable encore à intégrer en phase 6.

## Contexte

Le canvas et le mode séquence doivent manipuler les mêmes histoires. Le Player et l’aperçu doivent reproduire exactement leurs choix, variables et reprises ; les attentes survivent à la fermeture du navigateur.

## Décision retenue

Un moteur TypeScript pur, un registre métier par `(type, version)`, des graphes métier sans données React Flow et un registre UI distinct. Le moteur calcule des événements ordonnés et un nouvel état sérialisable. Le coordinateur committe l’ensemble localement avant projection. Horloge et hasard contrôlés, IDs de visite et de commande pour la déduplication.

## Alternatives et conséquences

Un moteur directement basé sur les nœuds React Flow couplerait sauvegardes et changements d’UI. Une simulation simplifiée divergerait dès les délais ou conditions. Des callbacks JS dans les histoires nuiraient à la validation, à la portabilité et à la sécurité. Ces trois alternatives sont écartées.

Le journal impose une stratégie de snapshots, migrations et rétention. Il s’agit du journal de progression et non d’un event sourcing généralisé à toute la plateforme. L’état de contrôle reste compact et les projections volumineuses sont paginées. Pas de parallélisme narratif arbitraire au premier périmètre ; plusieurs conversations sont néanmoins prises en charge.

Réévaluation des budgets et d’un worker après mesures. Aucun changement de format stable sans migration et tests. Références : [format](../STORY_FORMAT.md), [contrat des blocs](../BLOCK_SYSTEM.md), [moteur](../NARRATIVE_ENGINE.md).

## Précisions d’implémentation — phase 2

Le cœur se trouve dans `src/core/engine`, avec API publique `src/core/index.ts`. Réduit les effets par événements internes, mais ne propose pas de reducer public acceptant un journal non vérifié. Les checkpoints complets v1 sont restaurés purement après validation ; aucun disque ou réseau n’est requis. Les états commencent à `running`, sans bloc décoratif de démarrage. Une seule attente du token principal est active à la fois.

Le compteur actif est cumulé et sauvegardé, distinct du temps mural. L’ID d’événement repose sur partie/commande/ordinal ; celui d’exécution sur partie/token/adresse/visite. Les reçus comparent la commande canonique, sans prétendre fournir un hash de sécurité. Le PRNG d’extension est `xorshift32-v1`, lié à la version moteur ; aucun bloc aléatoire produit n’est exposé.

La source actuelle valide le document complet, puis compile les scènes à la demande. Les projections/reçus sont matérialisés en mémoire. Transport par manifeste/scène, stockage transactionnel, journal/snapshots paginés, compaction et migrations de release restent des objectifs explicites du coordinateur, sans second moteur.

Une mesure a justifié le remplacement des copies de visites par événement par une copie privée par commande : p95 local de 13,16 ms à 0,86 ms pour 100 blocs sur une scène de 1 000, sans muter l’état d’entrée. Un worker ou une structure persistante externe ajouterait une complexité injustifiée pour ce cas ; les parties longues et appareils mobiles restent à mesurer. Voir [recette](../PHASE_2_REVIEW.md).
