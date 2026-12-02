# Stratégie de tests, accessibilité et budgets

Statut : stratégie de référence issue de la préproduction. Tests web/intégrations implémentés en phase 1, moteur pur en phase 2, gestion des histoires et Studio aux phases 3/4. Les preuves effectives figurent dans [PHASE_1_REVIEW.md](PHASE_1_REVIEW.md), [PHASE_2_REVIEW.md](PHASE_2_REVIEW.md) et [PROGRESS.md](PROGRESS.md). Les scénarios des phases futures ci-dessous ne sont pas déclarés exécutés.

## Pyramide fondée sur les risques

| Niveau | Outil et environnement | Preuves attendues |
| --- | --- | --- |
| Métier | Vitest en Node, horloge/PRNG injectés | Moteur sans DOM, types de blocs, transitions, versions, diagnostics |
| Composants | Testing Library, DOM de test adapté | Édition au clavier, libellés, erreurs, conservation de saisie, modes accessibles |
| Intégration | IndexedDB dans vrais navigateurs, Supabase hébergé avec fixtures UUID contrôlées | Transactions, migrations, droits, protocole de sync/publication |
| E2E | Playwright Chromium/Firefox/WebKit | Parcours de bout en bout avec services réels isolés |
| Recette réelle | Safari iOS/macOS et Android, clavier, VoiceOver/NVDA | Audio, safe areas, cycle suspension, gestes et compréhension |
| Exploitation | Environnement de recette | Charge, restauration PostgreSQL et médias, retrait de contenu, audit |

Playwright WebKit ne remplace pas un test sur Safari iOS réel. Une émulation tactile ne prouve pas l’audio, la mémoire et le clavier virtuel d’un appareil. Les mocks ne sont pas utilisés pour déclarer opérationnelle une intégration qui n’existe pas.

## Scénarios du moteur

Histoires linéaires sans choix, branches et convergence ; choix rejoué/doublonné/invalide ; conditions imbriquées et types incompatibles ; variables globales/personnage/scène et réentrée ; transitions interchapitres ; délai échu pendant fermeture ; pause/vitesse/horloge en arrière ; ordre stable des échéances ; hasard déterministe quand ajouté ; absence de contenu ; fin et continuation ; erreur de bloc ; cycle local et cycle interscène ; budget de sécurité ; migrations de format et état ; version inconnue refusée sans perte.

Invariants vérifiés sur scénarios ciblés puis générations bornées si utile : même contenu/seed/commandes = mêmes événements et état ; snapshot + suffixe de journal = état courant ; un même `eventId` n’apparaît qu’une fois ; une position de nœud ne change pas le résultat ; simulation et Player produisent la même trace. Pas d’objectif arbitraire de nombre de tests ou de couverture globale ; chaque comportement critique et erreur identifiée doit être démontré.

Phase 2 : 32 tests de cœur couvrent les graphes, blocs, branches/convergence, portées, délais, idempotence, erreurs atomiques, cycles et checkpoints. La trace est comparée après sérialisation/restauration de chaque état, et les mêmes événements sont produits en mode simulation. Le suffixe d’un journal durable, les migrations de releases, la file multi-attentes, la chaîne média et la comparaison avec une UI Player restent à vérifier lors de leur implémentation ; aucun test simulant ces intégrations ne les remplace.

## Matrice d’interruptions et conflits

| Injection | Résultat requis |
| --- | --- |
| Fermeture avant commit local | Ancienne révision complète, aucun demi-message |
| Fermeture après commit avant affichage | Message restauré une seule fois |
| Envoi interrompu avant réponse | Réessai du même lot, reçu unique |
| Réponse serveur perdue | Aucun doublon après renvoi ; head correct |
| Crash avant acquittement local | Outbox renvoyée sans double écriture distante |
| Deux onglets écrivent | Un seul commit par révision ; autre onglet récupère l’état |
| Deux appareils divergent hors ligne | Conflit explicite ; deux branches conservées |
| Quota local atteint / IDB indisponible | Avancement suspendu avant confirmation ; récupération possible |
| Compte A déconnecté puis B connecté | Aucune lecture/sync croisée de sauvegarde ou cache privé |
| Échec d’upload ou publication répétée | Aucun catalogue partiel ; même résultat idempotent |
| Suppression d’un actif retenu | Refus ordinaire ou retrait modéré explicite, aucune disparition silencieuse |
| Migration échoue | Original intact ; reprise sur ancienne version possible |

Tester aussi permissions directes sur API/table/fonction/objet, pas seulement des boutons : A/B/propriétaire/visiteur/suspendu/modérateur, références d’autres histoires, contenu XSS, fichiers MIME trompeurs et dépassements de taille. Toute politique RLS a un cas autorisé et un cas refusé.

## Parcours E2E de référence

Compte → histoire → personnages/conversations → chapitres/scènes → rédaction séquentielle → branche sur canvas → simulation → correction d’une erreur de validation → publication privée → jeu → choix → fermeture → reprise → synchronisation sur second contexte → ajout d’un chapitre et continuation. Répéter les parcours essentiels à largeur mobile et avec clavier seul. La Community ajoute en phase 7 recherche, accès au détail, favoris, évaluations et bibliothèque sans fuite de brouillons.

## Appareils et conditions de mesure proposés

| Référence | Usage de recette |
| --- | --- |
| Portable Windows, CPU Intel i5 classe 4 cœurs, 8 Go RAM, GPU intégré, 1 920×1 080 | Performance desktop raisonnable, Chrome/Edge/Firefox + NVDA |
| MacBook Air M1, 8 Go, écran intégré | Safari macOS, clavier et VoiceOver |
| iPhone SE 3, 4 Go, petit écran | Safari iOS, safe areas, clavier, audio, suspension |
| Galaxy A54, variante 6 Go | Android intermédiaire, Chrome, tactile et consommation mémoire |
| iPad 9e génération | Tablette, portrait/paysage, Safari et canvas tactile |

Parc matériel cible, non présent ni testé dans cette mission. Disponibilité et versions OS supportées à confirmer avant achat/test ; consigner modèle, OS, version exacte du navigateur, build et protocole. Politique navigateur proposée dans [STACK.md](STACK.md). Tester aussi 320 px de largeur et absence de survol.

Mesures sur build de production, cache froid puis chaud, alimentation/thermique documentées ; réseau mobile de référence 10 Mbit/s descendant, 100 ms RTT, puis réseau dégradé et hors connexion. Après échauffement, relever médiane/p95, au moins 30 itérations d’interactions locales ; 5 chargements froids minimum. Les appareils réels sont requis avant d’annoncer un objectif mobile atteint.

## Budgets initiaux proposés

| Indicateur | Cible à vérifier |
| --- | --- |
| LCP catalogue/entrée Player, réseau de référence | ≤2,5 s ; catalogue mesuré à partir de la phase 7 |
| Réponse d’une interaction essentielle | ≤200 ms ; INP terrain lorsque trafic suffisant, latence lab sinon |
| JS initial compressé, framework inclus | Player ≤250 Kio, Studio ≤650 Kio ; React Flow absent du bundle Player |
| Transition moteur automatique, lot de 100 blocs | p95 ≤5 ms desktop, ≤16 ms mobile ; rendre la main entre lots |
| Commit IndexedDB par événement ordinaire | p95 ≤25 ms mobile, sans réécriture complète de l’historique |
| Gestes canvas et animations | Viser 60 FPS ; ≥95 % des frames ≤16,7 ms sur scène de référence |
| Synchronisation connectée | p95 ≤5 s après commit local dans les conditions définies ; pas une garantie réseau |
| Restauration locale à checkpoint récent | ≤1 s hors téléchargement de scène, même avec 10 000 messages conservés |
| Mémoire | Pas de croissance monotone après 20 ouvertures/fermetures de scène ; profiler allocations et nœuds DOM |

Jeux de charge : scène de 500 blocs/750 connexions sur desktop ; 200 blocs sur mobile puis stress à 1 000 blocs ; histoire de 200 scènes/10 000 blocs dont seule la scène utile est chargée ; conversation de 10 000 messages ; rafale de 1 000 événements à synchroniser. Aucun de ces jeux synthétiques n’est montré comme contenu communautaire réel.

Ces valeurs sont des budgets de conception, pas des performances mesurées. En cas d’écart, profiler avant ajout de worker/virtualisation/dépendance. Une limite de taille ou mise en garde éditoriale découle des mesures et ne tronque jamais silencieusement les données.

Mesure de phase 2 : lot chaud de 100 blocs, scène de 1 000 et 800 visites préalables, 30 échantillons, Node 24.23.0/macOS arm64 : médiane 0,57 ms, p95 0,86 ms après optimisation. Ce résultat porte uniquement sur le calcul local de ce scénario, hors chargement/rendu/persistance ; il ne valide pas les budgets mobiles ni les autres lignes du tableau. Le test ne pose pas de seuil de temps instable en CI ; la borne de 100 visites est vérifiée.

## CI et définition de terminé

Phase 1 : installation verrouillée, vérification de format, lint, typage strict, tests utiles et build ; première preuve Auth sur base locale. Ajouter tests d’intégration/RLS lors de leurs schémas puis E2E à mesure que les parcours existent. Base et comptes synthétiques isolés, aucun secret de production, nettoyage déterministe ; traces d’échec sans contenu privé. Checks obligatoires avant intégration, aucune désactivation d’une règle pour masquer un échec.

Pour chaque fonctionnalité : critères observables satisfaits, chemins d’erreur traités, tests adaptés au risque, desktop/mobile vérifiés, accessibilité des interactions essentielles, documentation et licences à jour. Pas de tests qui recopient seulement l’implémentation. Une phase se clôt par compte rendu et validation utilisateur, sans démarrage automatique de la suivante.

## Évolution : backend hébergé uniquement

Depuis la demande du 1 décembre 2026, aucune stack Supabase locale/Docker ne participe aux contrôles. `test:hosted` impose le projet désigné et des fixtures à UUID/marqueur propres à son exécution. Les contrôles offline vérifient le refus des mauvaises cibles et le nettoyage partiel sans toucher aux autres comptes. Les intégrations utilisent la vraie API hébergée et Storage ; aucune migration ou réinitialisation automatique en CI.

Les E2E gardent les fondations et le parcours d’auteur. Auth utilise des jetons réels à usage unique générés par admin.generateLink pour confirmer/récupérer ses propres comptes sans envoi d’e-mail, puis teste connexion/profil/déconnexion sur les deux origines loopback. La délivrabilité et le parcours PKCE depuis l’e-mail restent explicitement à vérifier après configuration SMTP ; les régressions PKCE du callback restent unitaires. Les nombres historiques de cas Mailpit dans les anciens bilans ne constituent pas une recette SMTP hébergée. Voir [ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md).

## Recette livrée en phase 4

Les commandes communes, le copier/coller, les références, le parcours et la disposition de mille blocs, l’historique, les lots de messages et la file d’envoi sont exercés sans navigateur. Les huit formulaires de blocs utilisent Testing Library et les véritables commandes métier. Un test retarde les écritures locales après annulation vers la version sauvegardée : la session ne doit pas être présentée comme stabilisée avant le nettoyage de son ancienne reprise.

La suite API des brouillons vérifie aussi le contrat Studio sur le projet hébergé : droits croisés, DML interdit, chargement de la seule scène, CAS contre les métadonnées, rollback, protection des destinations entrantes, layout seul et rejeu idempotent. Aucun accès privilégié n’est utilisé pour l’écriture d’auteur testée.

Le parcours auteur couvre les deux vues, propriétés, annuler/rétablir, rechargement, envoi interrompu, reprise explicite, conflit/export et navigation aller-retour projet/Studio. Les appareils mobiles utilisent des touchers natifs, avec les mêmes assertions que desktop. Un viewport réduit contrôlé vérifie que l’action d’envoi reste accessible lors de l’ouverture du clavier ; cette injection ne certifie pas les claviers des appareils physiques. La CI Linux vérifie Chromium, Firefox, WebKit et WebKit mobile. Les résultats, captures et limites figurent dans [PHASE_4_REVIEW.md](PHASE_4_REVIEW.md) et [PROGRESS.md](PROGRESS.md).

## Recette de phase 5

Le parcours auteur existant est prolongé avec une histoire synthétique originale et un vrai bloc image. Il vérifie : sources de simulation début/chapitre/scène/bloc et refus d’une révision périmée ; panne IndexedDB injectée avant présentation puis réessai sans doublon ; image privée/visualiseur ; choix et fin ; reprise de la copie exacte ; contacts et préférences ; conflit réel entre onglets ; simulation séparée et variable temporaire ; stores de contrôle sans historique de messages réécrit ; accès anonyme refusé aux nouvelles routes.

Les captures utilisent seulement des fixtures synthétiques. Les clics desktop et touchers mobiles restent natifs, avec les mêmes assertions. La CI Linux vérifie WebKit desktop indépendamment du défaut de coordonnées souris macOS déjà isolé en phase 4. La recette locale utilise Chromium, Firefox et WebKit mobile. Les résultats définitifs figurent dans [PHASE_5_REVIEW.md](PHASE_5_REVIEW.md).
