# Recette des fondations — Phase 1

Date : 1 décembre 2026. Phase 1 autorisée explicitement après préproduction. Aucun développement de phase 2 n’est inclus.

## Livrables réalisés

| Exigence de phase 1 | Réalisation |
| --- | --- |
| Initialisation et outillage | Next App Router, React, TypeScript strict, npm/Node verrouillés, Tailwind, ESLint, Prettier |
| Domaines | Modèles identité/profils/préférences, port de préférences, adaptateurs séparés et restrictions d’import |
| Design system initial | Tokens clair/sombre, focus visible, boutons/champs/statuts et cibles tactiles ; interface FR/EN centralisée |
| Tests et CI | Vitest/Testing Library, intégration PostgreSQL/Auth réelle, Playwright et workflow GitHub à deux jobs |
| Authentification | Inscription et confirmation, connexion, récupération, mot de passe changé puis déconnexion globale, protection du compte |
| Base de données | Supabase local/PostgreSQL 17, migration de profil privé, RLS et privilèges de colonnes testés |
| Persistance initiale | Préférences IndexedDB versionnées, commit avant confirmation, révision attendue et conflit explicite entre onglets |
| Git | Travail sur `main`, branche par défaut GitHub, commits et pushes par jalons sans réécriture |

## Preuves de vérification

Contrôles locaux : format, lint sans avertissement, typage strict et build de production réussis. Cinq tests unitaires/composants passent. Le test d’intégration de base passe avec les cas positifs et négatifs suivants : lecture propre, refus de lecture/mutation d’autrui, refus anonyme, colonnes interdites, insertion/suppression interdites et contraintes de nom.

Première recette E2E complète : **20 scénarios réussis**, cinq parcours sur Chromium, Firefox, WebKit et émulation mobile WebKit. Elle vérifie :

- Inscription, refus de connexion avant confirmation, confirmation via Mailpit, modification persistée du profil, connexion et déconnexion.
- Récupération avec les cookies initiaux effacés, changement de mot de passe, refus de l’ancien mot de passe et refus de réutiliser le lien.
- Bascule FR/EN avec langue de document correcte, redirection du compte non authentifié et destination de confirmation indépendante d’un paramètre externe.
- Sauvegarde des préférences puis restauration, annulation d’une transaction réellement écrite avant commit, conflit de révision entre deux onglets.
- Refus d’IndexedDB : message explicite et aucune confirmation mensongère de sauvegarde.

La [CI GitHub du jalon `eb232c7`](https://github.com/Itoshuga/Unsent/actions/runs/46620262145) est passée : jobs `checks` et `integration`, incluant la recette sur Linux après installation reproductible. La vérification visuelle de l’accueil desktop et du formulaire à 375 px est également effectuée. L’audit npm effectué à l’installation signale zéro vulnérabilité connue à cet instant ; ce résultat n’est pas une garantie permanente.

## Écarts et décisions pratiques

Les ports Supabase par défaut étaient occupés par une autre stack. Le projet utilise 55320–55324 ; aucune ressource de l’autre projet n’a été arrêtée. Un cache Turbopack avait mémorisé une interdiction de socket du sandbox ; nettoyage des seuls fichiers générés puis build avec permissions appropriées réussi, sans modification de règles de qualité.

Le preset ESLint Next dépendait d’un plugin React dont les peers excluaient ESLint 10. ESLint 9 signalait sa fin de support. Le projet utilise donc ESLint 10 avec les plugins Next, TypeScript et React Hooks compatibles directement, sans forcer les peers. TypeScript 6 est conservé dans la plage supportée par le parseur. Les règles Next/Core Web Vitals et Hooks sont actives.

La bascule de langue utilise un chargement de document complet, car le layout racine porte `lang`. Ce choix, issu d’un défaut réellement détecté en E2E, évite un texte anglais annoncé comme français. Les préférences sont locales à l’appareil ; leur présence ne constitue pas une sync de compte ni une progression de jeu.

## Limites de phase

Pas de moteur, bloc narratif, Studio, Player, catalogue ou publication. Pas de base distante, hébergement, PWA ni paiement. La suppression de compte, profils publics et administration/modération ne sont pas inclus dans le socle Auth de cette phase.

Recette physique iOS/Android, audits avec VoiceOver/NVDA, mesures de performance sur le parc complet et conformité WCAG globale restent à réaliser aux phases prévues. L’émulation mobile teste les dispositions et interactions ; elle ne prouve pas les contraintes matérielles. Les conditions juridiques, licence du code original et budget d’exploitation restent des décisions de propriétaire avant diffusion.

La phase suivante est le moteur narratif selon [NARRATIVE_ENGINE.md](NARRATIVE_ENGINE.md). Son démarrage attend la validation explicite de la phase 1.
