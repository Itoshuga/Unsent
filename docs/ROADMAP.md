# Roadmap et critères de passage

Statut : roadmap de référence. Phases 0 à 6 validées par les demandes de poursuite ; phase 7 livrée pour validation le 3 décembre 2026. L’ordre reprend les phases 0 à 10 d’`AGENTS.md`. **Aucune phase ne commence automatiquement après livraison de la précédente.** Les estimations initiales ci-dessous sont du cadrage, pas un relevé de temps passé ni une promesse de date.

## Hypothèses et estimation

Estimation de planification pour une personne expérimentée à temps plein, avec temps de revue et recette inclus dans l’effort technique. Les contributions éditoriales, juridiques, artistiques et sonores doivent être disponibles aux jalons utiles ; leurs délais et dépenses externes ne sont pas connus. Aucune date de sortie n’est engagée et la vélocité n’est pas encore mesurée.

| Phase | Effort technique indicatif | Résultat et condition de sortie |
| --- | --- | --- |
| 0 — Préproduction | Dossier livré pour validation | 17 livrables couverts, décisions et risques visibles ; accord explicite avant phase 1 |
| 1 — Fondations | 2–3 personnes-semaines | Application/outils, domaines, tokens, i18n initiale, tests, Auth et base, ports de persistance ; checks verts et droits de base testés |
| 2 — Moteur | 3–5 | Format, registre, événements, variables/conditions/choix, transitions, attentes, restauration pure ; trace déterministe et erreurs vérifiées sans UI |
| 3 — Histoires | 3–4 | CRUD réel histoires/chapitres/scènes/personnages/conversations/variables, bibliothèque média et brouillon cohérent |
| 4 — Studio | 5–8 | Canvas par scène et mode séquence communs, commandes/historique, inspecteur, validation, autosave ; rédaction de cinquante messages fluide |
| 5 — Player | 4–6 | Téléphone, applications initiales, médias, choix, rythme et aperçu commun ; scénario jouable et recette mobile/audio |
| 6 — Persistance/publication | 4–6 | Sync complète, reprises/conflits, releases immuables, extensions de chapitres ; première tranche privée acceptée de bout en bout |
| 7 — Communauté | 4–6 | Catalogue, recherche/filtres, détail histoire, profils, bibliothèque, favoris/notes ; accès restreint de recette tant que la phase 10 n’autorise pas le public |
| 8 — Enrichissement | 4–8 pour un lot borné | Nouveaux blocs et applications sélectionnés après retour alpha ; pas la totalité du catalogue théorique en un lot |
| 9 — Finalisation UX/mobile | 3–5 | PWA, confort tactile/accessible, finition du séquentiel/canvas, groupes/annotations et outils avancés utiles, budgets mesurés |
| 10 — Production | 5–8 | Modération/admin, licences/conditions, sécurité, charge, restauration et finition ; autorisation distincte de déployer/ouvrir |

Phases 1 à 6 : **21–32 personnes-semaines**, soit environ **26–40 avec une réserve de 25 %**. Phases 1 à 10 : **37–59**, soit **46–74 avec réserve**, hors extensions supplémentaires du catalogue et attentes externes. Ce sont des fourchettes de cadrage ; les réestimer après chaque phase, sans réduire la recette pour tenir une estimation initiale.

## Périmètre livré de phase 3

Le périmètre suivant de phase 3 est livré ; voir le [bilan](PHASE_3_REVIEW.md). La prochaine phase requiert une nouvelle validation :

1. Définir les opérations métier et adaptateurs réels du brouillon à partir du format exécuté : créer, lire, renommer, modifier, dupliquer, supprimer et réorganiser avec références cohérentes. Ajouter les champs enrichis seulement avec leur usage et leur versionnement.
2. Ajouter migrations versionnées, droits propriétaire et tests d’accès croisé pour histoires/chapitres/scènes/personnages/conversations/variables. Aucun droit de publication implicite, aucune base distante créée par défaut.
3. Implémenter les services de brouillon avec contrôle de révision et erreurs explicites ; ne pas modifier silencieusement un état plus récent d’un autre onglet.
4. Construire les écrans de gestion nécessaires, adaptés mobile et clavier, avec états vides/chargement/erreur et données réellement persistées. Canvas, inspecteur nodal et Player attendent leurs phases.
5. Introduire la bibliothèque de ressources privée : formats/tailles/quotas et références, réutilisation d’un actif, refus de suppression dangereuse. Revoir la chaîne d’optimisation et ses dépendances/licences avant installation.
6. Vérifier opérations, duplication/remappage, références après suppression, droits directs API/base/Storage et parcours de création/rechargement sur navigateurs de référence.
7. Actualiser documentation et inventaire si nécessaire, commiter/pousser les jalons sur `main`, livrer le bilan et s’arrêter avant le Studio.

Sortie : un compte crée et retrouve après rechargement un véritable brouillon cohérent avec ses chapitres, scènes, personnages, conversations, variables et médias privés ; un autre compte ne peut ni le lire ni le modifier. Aucun catalogue de fausses histoires ni outil de rédaction simulé.

## Dépendances et jalons suivants

**Phase 2** dépend des frontières et outils : stabiliser le format seulement après scénarios purs, cycles, reprise et migrations. Les premiers blocs sont ceux de [BLOCK_SYSTEM.md](BLOCK_SYSTEM.md), pas tout le catalogue. Le coordinateur et le contrat de sauvegarde sont conçus dès cette phase même si la sync finale attend la phase 6.

Jalon réalisé : exécution déterministe, huit blocs, variables/conditions/choix, événements, délais, checkpoints purs et protections de cycles ; 32 tests de cœur et compilation sans DOM. Seule la version initiale existe : les versions inconnues sont refusées, aucune migration historique fictive. Transport de scènes, validation statique de publication et journal durable restent explicitement à la phase 6.

**Phase 3** dépend du format : transactions de brouillon et permissions, opérations sur chapitres/scènes, références partagées et médias privés/variantes. Livrer des écrans d’administration de contenu strictement nécessaires ; ne pas créer un faux Studio avec données codées en dur.

**Phase 4** dépend des commandes métier et dépôts : introduire React Flow, adaptateur de projection et historique commun ; séquence mobile et alternative clavier dès le début. Les commandes et vérifications structurelles sont livrées ; le téléphone, son aperçu et la simulation attendent la phase 5. Les fonctions avancées différées sont documentées, pas présentées comme déjà terminées.

**Phase 5** dépend du runtime et des médias : applications fictives réellement navigables, notifications et projection, animation/audio accessibles ; réutiliser cette composition dans le Studio. La progression locale est requise pour la recette ; ne pas attendre la phase 6 pour réfléchir aux transactions.

**Phase 6** ferme la tranche : brancher sync, conflits, publication et historique de versions, reprise sur autre appareil et ajout de chapitre. Le scénario privé inclut une vraie publication et aucun contenu communautaire simulé. Recette des interruptions obligatoire.

**Phase 7** apporte la découverte et les profils en environnement de recette fermé. Les évaluations et favoris sont réellement persistés ; catalogue vide correctement traité. Publication ouverte et profils exposés publiquement attendent l’outillage de modération et l’autorisation d’ouverture.

**Phase 8** se décide par lots après retour d’usage : par exemple appels/vocaux avancés puis notes/galerie, ou nouvelles mécaniques variables/fins. Chaque lot comprend schémas, exécuteurs, migrations, UI et tests ; le catalogue complet d’`AGENTS.md` est un horizon produit, pas une promesse sur 4–8 semaines.

**Phase 9** finalise les usages déjà testés sur mobile : installation et cache PWA cohérents avec releases/auth, navigation hors ligne explicitement téléchargée, ergonomie avancée, accessibilité/performances mesurées sur le parc défini. Pas de report des contraintes mobiles de base jusqu’ici.

**Phase 10** conditionne la diffusion : droits et documents juridiques validés, signalements/retraits/suspensions fonctionnels, administration tracée, sauvegardes restaurées en exercice, revue sécurité et licences, budgets d’exploitation, recette de régression et finition éditoriale/sonore. Déploiement et ouverture nécessitent leur autorisation explicite ; aucun push automatique n’est associé à la validation documentaire.

## Discipline de livraison

À partir de la phase 1, l’utilisateur demande explicitement des commits et pushes réguliers directement sur `main`, branche par défaut du dépôt. Conventional Commits en anglais par changement cohérent, sous l’identité configurée ; aucun force push ni réécriture. La mise à jour de `PROGRESS.md`, les limitations et les écarts aux critères font partie de chaque clôture. Les dépendances supplémentaires exigent motif, compatibilité et licence ; une nouvelle décision remplace un ADR sans effacer sa motivation historique.

## Phase 4 livrée

Canvas par scène, bibliothèque des huit blocs, inspecteur, connexions, séquence mobile, rédaction par lots, historique partagé et autosauvegarde/reprise sont opérationnels. [Bilan](PHASE_4_REVIEW.md). Le point d’arrêt est avant le Player et sa simulation. Les budgets de performance sur appareils réels et les extensions avancées restent des jalons distincts, sans être annoncés atteints par les tests de structure.

## Phase 5

Téléphone privé, Messages/Contacts/Notifications/Réglages, message image, choix, animations accessibles, copie de contenu, transactions locales et aperçu/simulation communs. [Bilan et limites](PHASE_5_REVIEW.md). La prochaine phase est la persistance distante et la publication ; elle ne commence pas automatiquement. Vocaux et vidéo nécessitent encore leur chaîne d’import, formats/transcriptions et recette : aucun faux lecteur n’est exposé.

## Phase 7 livrée

Catalogue et recherche PostgreSQL, filtres, fiches, profils volontaires, présentations de releases, favoris/notes et bibliothèque paginée sont intégrés en recette fermée. [Bilan](PHASE_7_REVIEW.md) et [guide](COMMUNITY.md). La CI du code communautaire passe 95 E2E sur les quatre profils de référence ; les parcours essentiels sont aussi vérifiés localement. L’ouverture publique attend la modération et l’autorisation de phase 10. Arrêt avant phase 8 ; aucun lot de nouveaux blocs ou d’applications n’est démarré automatiquement.
