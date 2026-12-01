# ADR 0002 — Moteur pur commun, événements et format indépendant

Date : 1 décembre 2026. Statut : proposé.

## Contexte

Le canvas et le mode séquence doivent manipuler les mêmes histoires. Le Player et l’aperçu doivent reproduire exactement leurs choix, variables et reprises ; les attentes survivent à la fermeture du navigateur.

## Décision proposée

Un moteur TypeScript pur, un registre métier par `(type, version)`, des graphes métier sans données React Flow et un registre UI distinct. Le moteur calcule des événements ordonnés et un nouvel état sérialisable. Le coordinateur committe l’ensemble localement avant projection. Horloge et hasard contrôlés, IDs de visite et de commande pour la déduplication.

## Alternatives et conséquences

Un moteur directement basé sur les nœuds React Flow couplerait sauvegardes et changements d’UI. Une simulation simplifiée divergerait dès les délais ou conditions. Des callbacks JS dans les histoires nuiraient à la validation, à la portabilité et à la sécurité. Ces trois alternatives sont écartées.

Le journal impose une stratégie de snapshots, migrations et rétention. Il s’agit du journal de progression et non d’un event sourcing généralisé à toute la plateforme. L’état de contrôle reste compact et les projections volumineuses sont paginées. Pas de parallélisme narratif arbitraire au premier périmètre ; plusieurs conversations sont néanmoins prises en charge.

Réévaluation des budgets et d’un worker après mesures. Aucun changement de format stable sans migration et tests. Références : [format](../STORY_FORMAT.md), [contrat des blocs](../BLOCK_SYSTEM.md), [moteur](../NARRATIVE_ENGINE.md).
