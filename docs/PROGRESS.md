# État du projet

Dernière mise à jour : 1 décembre 2026.

## Phase actuelle

**Phase 0 validée par l’utilisateur ; phase 1 — fondations techniques en cours.** L’utilisateur a explicitement demandé des commits et pushes réguliers sur `main`, qui est désormais la branche locale suivie et la branche distante par défaut. Référence principale : [AGENTS.md](../AGENTS.md).

## Travail terminé

- Lecture des 47 sections et audit récursif : dépôt applicatif vide, aucun commit initial, seul document de vision fourni.
- Documentation des 17 livrables de la section 46, indexés dans [PREPRODUCTION.md](PREPRODUCTION.md).
- Choix argumentés de stack, modèle modulaire, contrat du moteur et blocs, format versionné, modèle de données et garanties de progression/publication.
- Stratégies desktop/mobile, direction artistique, accessibilité, tests, risques, périmètre jouable et roadmap.
- Historique local par ensembles cohérents sur `codex/preproduction-architecture`, sans changement de l’identité Git ni push.

Les éléments ci-dessus décrivent la clôture documentaire de phase 0. En phase 1, les outils, l’interface FR/EN, les parcours Auth locaux, le profil privé et les préférences IndexedDB sont implémentés ; leur recette d’intégration et navigateur reste en cours. Le moteur, le Studio et le Player ne sont pas commencés.

## Décisions importantes proposées

1. Next/Supabase comme monolithe modulaire ; `core` indépendant des frameworks et services externes.
2. Même graphe pour canvas/séquence ; même moteur pour Player/simulateur ; layout séparé.
3. Transaction locale par événement avant confirmation, outbox/reçus idempotents et conflits conservés.
4. Releases et médias immuables, partie fixée à une version, continuation additive vérifiée.
5. Première tranche privée après phase 6 ; pas d’ouverture publique avant modération et recette de production.

Ces décisions restent proposées jusqu’à validation de la phase 0. Voir les [ADR](decisions/0001-modular-web-architecture.md) et les arbitrages à valider dans le dossier de synthèse.

## Vérifications de cette mission

Relecture de cohérence des contrats et de la roadmap ; contrôle des liens locaux et fragments Markdown ; syntaxe des exemples JSON, références et ports de l’histoire minimale ; calcul de contraste des couleurs principales ; vérification d’absence de code applicatif, manifestes et lockfiles ; contrôle d’intégrité d’`AGENTS.md` et `git diff --check`. Historique et propreté Git vérifiés après les commits finaux.

Aucun typage, lint, test applicatif ou build exécuté : il n’existe ni application ni infrastructure correspondante, conformément à la phase 0. Les budgets et comportements décrits devront être démontrés lors des phases prévues.

## Limites et problèmes connus

- Les versions exactes publiées, peer dependencies, transitives et vulnérabilités ne sont pas auditées sur un lockfile absent. La consultation directe du registre depuis le shell échoue par DNS ; les sources officielles web utilisées sont citées dans les documents.
- Appareils de référence proposés, aucun test matériel réel dans cette mission. Identité visuelle proposée sans maquette d’application réalisée.
- Modèle SQL et interfaces non implémentés ; les futurs tests peuvent imposer des ajustements documentés avant stabilisation.
- Budget, équipe, hébergeur/région, politiques juridiques et licence du code original restent à décider ; aucun service externe souscrit ou créé.
- État réel du remote non inspecté ; aucun fetch/push et aucune autorisation de publication distante déduite des commits locaux.

## Prochaine étape autorisable

Présenter les conclusions et recueillir la validation de phase 0. Après autorisation explicite, exécuter uniquement la phase 1 décrite dans [ROADMAP.md](ROADMAP.md) : outils/versions, structure, tokens, tests, Auth/base locale et ports de persistance. Ne pas démarrer automatiquement ni développer le moteur avant sa propre phase.
