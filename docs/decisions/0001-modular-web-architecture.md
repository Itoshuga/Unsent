# ADR 0001 — Application web modulaire et dépendances progressives

Date : 1 décembre 2026. Statut : proposé, en attente de validation de la phase 0.

## Contexte

Trois expériences partagent une même histoire : création, jeu et découverte. Le dépôt ne contient aucune application. L’architecture doit soutenir le mobile, les publications et une éventuelle distribution future sans imposer des services ou packages prématurés.

## Décision proposée

Une application Next.js App Router, un backend PostgreSQL/Auth/Storage Supabase et des modules TypeScript par domaine. Moteur et contrats purs, adaptateurs d’infrastructure injectés, représentations UI séparées. Un package npm initial et installation des dépendances seulement à l’apparition du besoin. IndexedDB enveloppé par `idb` pour les transactions locales.

## Alternatives et conséquences

Une SPA Vite simplifierait un éditeur isolé mais imposerait des choix supplémentaires pour le catalogue public et les routes serveur. Des microservices ou un monorepo multipackage ajouteraient de l’exploitation et des frontières de livraison sans besoin démontré. Un moteur dépendant de React accélérerait un premier écran mais empêcherait les tests purs et une simulation commune fiable.

Le coût accepté est la discipline de séparation client/serveur Next et la dépendance opérationnelle à Supabase. Des dépôts explicites, des migrations SQL et un format de contenu portable réduisent ce couplage sans prétendre rendre l’Auth interchangeable gratuitement.

Réévaluation si plusieurs applications indépendantes sont réellement distribuées, si un traitement média doit dépasser les limites d’une requête, ou si des mesures établissent une limite de l’hébergement choisi. Références : [stack](../STACK.md), [architecture](../ARCHITECTURE.md).
