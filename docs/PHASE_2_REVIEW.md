# Recette de phase 2 — moteur narratif

Date : 1 décembre 2026. La demande « Continue avec l’étape suivante » autorise cette phase après les fondations. La phase 3 n’est pas commencée. `AGENTS.md` conserve son empreinte initiale ; aucune dépendance supplémentaire, migration SQL, interface Studio/Player ou création de service distant.

## Résultat livré

Le cœur `src/core` peut charger et valider un document narratif, initialiser une partie ou une simulation, exécuter des graphes via un registre extensible, produire des événements ordonnés et restaurer un checkpoint JSON. Les commandes et sorties sont strictement validées. Les interfaces publiques sont exportées par `src/core/index.ts` et décrites dans [NARRATIVE_ENGINE.md](NARRATIVE_ENGINE.md).

Huit modules v1 : texte, choix, condition, affectation de variable, délai, transition de scène/chapitre, fin et attente de continuation. Les histoires linéaires n’exigent aucun choix. Les données graphiques ne font pas partie du graphe exécuté. Aucun contenu synthétique n’est affiché dans l’application : les histoires originales de recette sont réservées aux tests.

## Preuves

`npm run check` réussit : format, lint sans avertissement, typage Next/TypeScript strict, compilation supplémentaire du cœur avec ES2022 sans types DOM/Node, **37 tests** et build de production. Les cinq tests de fondations sont conservés ; **32 tests concernent le cœur**.

| Risque | Comportement vérifié |
| --- | --- |
| Contenu invalide | JSON non sérialisable, cycles, accesseurs, tableaux creux, version inconnue, références/ports/types/configurations invalides refusés |
| Couplage UI | Tests Node et compilation sans DOM ; restrictions d’import framework/stockage/Node ; pas de timer ni horloge système |
| Registre extensible | Module mainteneur ajouté sans modifier le moteur ; doublons d’enregistrement refusés |
| Branches | Options conditionnelles, réponse rejetée si indisponible, deux chemins et convergence, variables influençant une condition |
| Frontières | Globales/personnages conservés, locales de scène libérées/réinitialisées à la réentrée, transition interchapitre |
| Messages | Plusieurs conversations ciblées, ordre par séquence, IDs distincts, réponse du joueur unique |
| Idempotence | Commande identique reconnue avant contrôle de révision, ID réutilisé avec autre contenu refusé, choix déjà consommé refusé |
| Temps | Délai absolu après fermeture, actif cumulé, pause/reprise, réveil prématuré, horloge murale reculant et compteur actif réinitialisé |
| Reprise pure | Sérialisation/restauration à chaque checkpoint et continuation avec événements/état exactement identiques ; versions/identité/projections incohérentes refusées sans toucher l’entrée |
| Erreurs | Exception, mutation de contexte, port inconnu, effet invalide après effet valide : aucun demi-message, lot annulé, erreur localisée |
| Boucles | Lot borné, plafond traversant plusieurs commandes/scènes/chapitres ; délai nul ne réinitialisant pas la protection |
| Hasard | Extension mainteneur utilisant `xorshift32-v1`, état sauvegardé et mêmes tirages après restauration ; aucun bloc aléatoire produit ajouté |
| Simulation | Même moteur et mêmes événements, départ ciblé explicitement réservé à la simulation |

La [CI du jalon moteur a376a26](https://github.com/Itoshuga/Unsent/actions/runs/46632401636) est **terminée avec succès**, jobs `checks` et `integration`. Elle contrôle aussi les régressions des fondations : installation Linux verrouillée, audit/inventaire, Supabase local, test d’intégration RLS et 20 parcours E2E sur Chromium, Firefox, WebKit et un format mobile WebKit. Aucun test désactivé pour contourner un échec.

## Mesure et décision de performance

Fixture synthétique : scène de 1 000 blocs/1 998 connexions, branches déterministes sans effets, compilation de scène préalable, 800 visites déjà effectuées, 30 mesures du même lot suivant de 100 blocs. Node 24.23.0, macOS arm64, processus local ; hors rendu, réseau et persistance. Commande reproductible dans [DEVELOPMENT.md](DEVELOPMENT.md).

La première mesure relevait médiane 10,55 ms et p95 13,16 ms : copies et gel récursif des compteurs à chaque événement. Après profilage du chemin, une copie privée par commande remplace ces copies successives ; les contextes et résultats restent figés, et le rollback garde l’état d’entrée intact. Nouvelle mesure : **médiane 0,57 ms, p95 0,86 ms**. Le test vérifie les 100 visites et l’arrêt du lot ; le seuil de temps n’est pas une assertion instable en CI.

Cette mesure satisfait le budget desktop proposé pour ce cas local, sans démontrer les budgets mobiles ni une partie longue. Les références physiques et la conversation de 10 000 messages restent à mesurer lors de l’intégration ; aucun worker ajouté sans nécessité.

## Limites explicites

- Source de contenu en mémoire validant un document complet ; compilation par scène à la demande. Transport par manifeste/scène et vérification cryptographique des publications en phase 6.
- Restauration pure d’un checkpoint complet v1. Pas encore de transaction IndexedDB de progression, journal durable/rejeu de suffixe, outbox, synchronisation, résolution multi-appareils ou migration entre releases. Aucun gain de durabilité présenté comme acquis avant ces adaptateurs.
- Projections et reçus complets en mémoire ; pagination/compaction/rétention à concevoir avec le stockage, sans perdre la déduplication. Limites JSON strictes documentées ; pas de troncature silencieuse.
- Validation structurelle/référentielle et protection de boucle à l’exécution. Analyse statique globale d’accessibilité/cycles et validation de publication détaillée en phase 6.
- Définitions initiales de personnages/médias minimales. Aucun CRUD, média exécuté, notification, application téléphonique, écran de jeu ou éditeur. Les versions inconnues sont refusées ; aucune fausse migration d’une version historique inexistante.
- L’hôte futur devra conserver le compteur de temps actif et confirmer chaque transition avant effets de présentation. Le checkpoint n’est pas une signature de confiance ni un mécanisme d’anti-triche.

## Git et passage de phase

Jalons cohérents poussés directement sur `main`, conformément à la consigne : `6b7d80d` (format/registre), `a376a26` (exécution/reprise/tests), puis documentation de clôture. `main` est confirmée comme branche GitHub par défaut. Aucun force push, changement d’identité ou co-auteur ajouté.

La prochaine phase autorisable est la **phase 3 — gestion des histoires** : brouillons, chapitres/scènes, personnages/conversations/variables, ressources privées et permissions. Son détail figure dans [ROADMAP.md](ROADMAP.md). Attendre la validation utilisateur avant de la commencer.
