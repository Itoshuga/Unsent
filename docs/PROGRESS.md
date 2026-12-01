# État du projet

Dernière mise à jour : 1 décembre 2026.

## Phase actuelle

**Phase 2 — moteur narratif en cours, autorisée par la demande « Continue avec l’étape suivante ».** La phase 1 est terminée. L’utilisateur demande de commiter et pousser progressivement sur `main`, branche locale suivie et branche distante par défaut. La phase 3 reste hors périmètre.

## Fonctionnalités et fondations terminées

- Socle Next App Router/React/TypeScript strict, runtime et dépendances exactes verrouillés, Tailwind, ESLint 10 et Prettier.
- Interface FR/EN, tokens clair/sombre, navigation, formulaires accessibles, états d’erreur et préférences de réduction des animations.
- Supabase local/PostgreSQL 17 sur ports dédiés ; migration de profil privé, RLS et privilèges de colonnes.
- Inscription avec confirmation par e-mail local, connexion, récupération et changement de mot de passe, déconnexion, accès privé au compte et modification du nom.
- Préférences de l’appareil dans IndexedDB, données validées/versionnées, écriture confirmée seulement après commit et conflit de révision explicite entre onglets.
- Tests unitaires/composants, tests d’intégration sur la vraie API locale et E2E multi-navigateurs ; CI GitHub sans secret de production.
- Inventaire de 366 dépendances verrouillées, variantes optionnelles incluses, revue des licences particulières documentée.

Les 17 livrables de préproduction restent indexés dans [PREPRODUCTION.md](PREPRODUCTION.md). Le [guide de développement](DEVELOPMENT.md) permet la reprise locale ; le [bilan de recette](PHASE_1_REVIEW.md) détaille les preuves et limites.

## Vérifications réalisées

Format, lint sans avertissement, typage strict et build de production réussis. **5 tests unitaires/composants, 1 test d’intégration couvrant plusieurs cas RLS et 20 parcours E2E** passent localement. Les E2E exécutent cinq parcours sur Chromium, Firefox, WebKit et un format mobile WebKit, avec de vrais comptes synthétiques, e-mails Mailpit et transactions IndexedDB.

La [CI GitHub du jalon applicatif eb232c7](https://github.com/Itoshuga/Unsent/actions/runs/46620262145) est terminée avec succès : jobs `checks` et `integration`, installation reproductible sur Linux, audit npm, contrôle d’inventaire, base locale/RLS et recette E2E. Les mêmes fonctions avaient été vérifiées sur macOS local. Aucun test applicatif n’est désactivé pour contourner une erreur.

Contrôle visuel : accueil desktop et formulaire d’inscription à 375 px, typographie et champs lisibles, navigation et disposition cohérentes. `AGENTS.md` conserve son empreinte initiale ; aucun secret, fichier d’environnement, média tiers ou sortie de build n’est ajouté à Git.

## Décisions importantes

1. Conservation du monolithe modulaire et de la séparation modèle/port/adaptateurs ; aucun moteur ou dossier futur vide créé.
2. TypeScript 6 dans la plage supportée par le parseur, ESLint 10 avec plugins Next/TypeScript/Hooks compatibles directement. Pas d’override de peers ; voir STACK.
3. Seul `profiles` est implémenté du modèle distant préliminaire, avec profil privé. Les préférences sont locales à l’appareil ; aucune sync de progression n’est simulée.
4. Chargement de document complet à la bascule de langue pour mettre à jour le `lang` du layout racine ; défaut découvert puis corrigé par E2E.
5. Ports Supabase 55320–55324 pour préserver une autre stack existante. Aucun service distant, hébergement ou base distante créé.
6. Commits Conventional Commits en anglais et pushes sur `main`, conformément à la demande explicite ; pas de force push ni changement d’identité Git.

## Limites et problèmes connus

- Appareils physiques iOS/Android, lecteurs d’écran VoiceOver/NVDA et budgets du parc de référence restent à vérifier aux jalons prévus. L’émulation mobile ne constitue pas une recette matérielle ni une certification WCAG.
- Profils publics, suppression de compte, modération/administration, médias, moteur, Studio, Player, publication et progression multi-appareils ne sont pas inclus dans la phase 1.
- Les binaires transitifs Sharp/libvips, Lightning CSS et les données caniuse-lite imposent une revue des notices à la préparation d’artefacts distribués ; l’inventaire et les références sont dans LICENSES. Aucun binaire de dépendance n’est versionné.
- Budget, équipe, hébergement/région, politiques juridiques et licence du code original restent des décisions de propriétaire avant diffusion.
- Dans le sandbox local, Turbopack peut mémoriser une erreur de socket ; nettoyage des fichiers générés puis build avec les permissions appropriées a réussi. Le build Linux CI est également passé, sans contournement du compilateur.

## Jalon en cours — phase 2

Format narratif JSON strict, validation des références et des ports, variables typées et expressions structurées ; registre extensible et huit modules de blocs sans interface graphique. Exécution déterministe, événements ordonnés, choix idempotents, transitions et portées, délais explicites, checkpoints JSON et budget anti-boucle sont implémentés. Les 37 tests unitaires/composants (dont 32 pour le cœur narratif) passent, ainsi que lint et double compilation stricte, dont une sans types DOM/Node. La recette complète et la mise à jour des contrats documentaires sont en cours. Aucune dépendance supplémentaire installée, aucun écran ni stockage applicatif ajouté.

La phase 3, gestion applicative des histoires, nécessitera une validation distincte. Les exigences fondamentales d’AGENTS.md restent inchangées.
