# Architecture générale

Statut : architecture de préproduction retenue. Les fondations, le cœur narratif, la gestion des histoires et le premier Studio sont implémentés. La structure ci-dessous reste une cible progressive pour les domaines futurs ; elle ne décrit pas des dossiers vides à créer. Le bilan et les limites actuelles sont dans [PROGRESS.md](PROGRESS.md).

## Frontières et dépendances

```mermaid
flowchart TD
  Routes[Routes Next et contrôleurs] --> Services[Services applicatifs par domaine]
  Studio[Studio : canvas et séquence] --> Commandes[Commandes d’édition]
  Commandes --> Story[Contrats et validation des histoires]
  Player[Player et simulateur] --> Runtime[Coordinateur de session]
  Runtime --> Engine[Moteur pur]
  Engine --> Blocks[Registre des blocs métier]
  Blocks --> Story
  Services --> Story
  Runtime --> Ports[Ports de persistance et contenu]
  Services --> Ports
  Ports -. implémentés par .-> Infra[Adaptateurs IndexedDB et Supabase]
```

Le diagramme montre les dépendances de code ; un port est une interface importée par les adaptateurs, pas un service qui les importe. La composition de l’application injecte ces adaptateurs. Les modules métier n’importent ni React, Next, React Flow, DOM, Supabase, Zustand ni IndexedDB.

| Domaine | Possède | Ne décide pas |
| --- | --- | --- |
| Identity | Authentification, session, préférences privées | Profil public ou droits narratifs |
| Profiles | Nom public, bio, avatar, créateur | E-mail et secrets Auth |
| Stories | Métadonnées, chapitres, scènes, personnages, conversations, variables de définition | Progression d’un joueur |
| Narrative | Contrats versionnés, conditions, validation, blocs, moteur | Affichage et réseau |
| Studio | Commandes d’édition, historique, layout et projections canvas/séquence | Règles d’exécution |
| Smartphone | Applications fictives modulaires et navigation | Exécution du graphe |
| Player | Session, projection des événements, interaction avec le moteur | Modification du brouillon |
| Progression | Journal local, checkpoints, outbox, synchronisation | Contenu des versions publiées |
| Publication | Validation, compilation, versions immuables et migration | Modification d’une version en place |
| Media | Actifs, variantes, accès, références et cycle de vie | Choix narratifs |
| Community | Catalogue, recherche, favoris, évaluations et bibliothèque | Accès aux brouillons ou réponses privées |
| Moderation / Administration | Signalements, visibilité, suspensions, audit | Contourner les permissions sans action tracée |

Relations et personnages partagent des identifiants stables dans `stories` ; les changements en partie appartiennent à `progression`. Un nom de dossier n’oblige pas à créer un package ni une couche vide.

## Structure cible progressive

```text
src/
  app/                       routes, layouts, handlers ; composition légère
  core/
    story/                   contrats et validation du contenu
    engine/                  état, commandes, échéances, reducer et checkpoints
    blocks/
      message/{definition,schema,executor}.ts
      choice/ ...             chaque type autonome
    ports/                   dépôts et horloge, uniquement si partagés
  domains/
    identity/                application, interfaces, adaptateurs propres
    profiles/
    stories/                 édition de l’agrégat narratif
    media/
    publication/
    progression/
    community/
    moderation/
  features/
    studio/
      commands/              mêmes opérations pour les deux modes
      canvas/                adaptateur React Flow
      sequence/              projection accessible du même graphe
      blocks/message/        node.tsx, editor.tsx, contribution au registre UI
    player/                  coordinateur, présentation, blocs visibles
    smartphone/
      apps/{messages,contacts,notifications,settings}/
  infrastructure/
    supabase/                clients navigateur/serveur distincts
    indexed-db/              schéma local, transactions et migrations
  ui/                        tokens et composants accessibles communs
  i18n/                      dictionnaires FR/EN de l’interface
supabase/
  migrations/                futures migrations SQL versionnées
tests/
  integration/
  e2e/
docs/
```

Les médias de jeu sont du contenu hébergé avec permissions, pas des fichiers publics copiés dans `public/`. Les tests unitaires sont colocalisés avec les comportements métier. Les entrées `core`, `studio` et `player` d’un type de bloc restent distinctes pour empêcher un import transitif React dans le moteur. Ajouter un bloc nécessite son module métier, sa contribution UI si utile et son inscription explicite aux registres concernés.

## Flux essentiels

**Éditer** : geste UI → commande validée → mutation atomique graphe/layout → sauvegarde locale de révision → outbox → sauvegarde distante par comparaison de révision. Annuler est une commande inverse avec nouvelle révision, pas une réécriture silencieuse d’un historique déjà synchronisé.

**Jouer** : charger manifeste immuable → vérifier versions et hash de scène → commande moteur → événements et nouvel état calculés → transaction locale → projection UI → envoi du journal par lots. La durabilité locale précède l’affichage confirmé d’un message. Voir [PERSISTENCE.md](PERSISTENCE.md).

**Simuler** : compiler un snapshot de brouillon en mémoire → même moteur et Player → dépôts de simulation isolés. Le mode accéléré injecte une horloge contrôlée. Modifier le brouillon n’altère pas une simulation en cours : relance explicite.

**Publier** : figer une révision → valider → préparer les contenus immuables → transaction de publication avec toutes les références prêtes → changer la visibilité du catalogue. Voir [PUBLICATION.md](PUBLICATION.md).

## Frontière serveur et état

Catalogue public et métadonnées rendus côté serveur ; outils interactifs et session de jeu côté client, chargés à la demande. Les services côté serveur vérifient identité, appartenance et validation sur chaque mutation. Les transactions multi-tables passent par des fonctions PostgreSQL limitées, sans clés privilégiées dans le navigateur.

L’état distant n’est pas recopié dans un store global. Les composants lisent des projections ; le moteur et les commandes demeurent les seules voies de modification métier. Le Studio utilise un contrôleur par session d’édition, observé via useSyncExternalStore, et un historique borné ; aucun second store global n’est nécessaire. Zustand reste une transitive de React Flow. Aucun appel réseau pendant un exécuteur de bloc.

Pas de worker obligatoire au départ : traiter un budget de blocs par tranche, mesurer, puis extraire le calcul dans un Web Worker seulement si nécessaire sans changer les contrats. Pas de service permanent pour faire avancer une histoire : le navigateur rattrape les échéances persistées à la reprise.

## Internationalisation et évolutivité

Interface FR/EN avec clés centralisées, formats `Intl`, messages d’erreur traduisibles et longueurs variables. Les textes narratifs portent la langue du contenu ; ne jamais les traduire automatiquement comme des libellés UI. Identifiants de textes stables et packs de traduction futurs sont possibles sans changer les IDs des blocs.

En phase 2, ESLint et une compilation ES2022 sans types DOM/Node protègent le cœur ; le registre et les exécuteurs sont testés sous Node. Le point d’entrée public est `src/core/index.ts`. Le chargement actuel prend un document complet validé, puis compile les scènes à la demande ; le transport par manifeste et scène, les transactions de progression et les projections paginées restent à intégrer en phase 6. Une extraction ultérieure du moteur en package ou du traitement de médias en worker reste possible, sans création préventive de package ni dépendance supplémentaire.

## Édition livrée en phase 4

Le domaine `studio/model` conserve documents, commandes, index de références, historique et file d’envoi indépendants de l’interface. `studio/application` coordonne leur usage et expose les ports de scène ; les adaptateurs Supabase/IndexedDB restent en infrastructure. Le canvas et la séquence ne possèdent aucune exécution narrative concurrente. Le chargement initial est limité à la scène utile plus les définitions et IDs partagés. Voir [ADR 0007](decisions/0007-studio-editing-and-scene-persistence.md).

## Player et simulation de phase 5

`player/model` décrit source et téléphone sans UI/infrastructure ; `player/application` coordonne moteur, horloge et port de transaction locale. L’adaptateur IndexedDB sépare contrôle/source/messages et confirme la transaction avant présentation. Les applications Messages, Contacts, Notifications et Réglages ont chacune leur module UI, enregistré explicitement. Les composants du téléphone et ce coordinateur sont identiques dans l’aperçu Studio et la lecture privée. La copie de contenu n’est chargée pour une simulation qu’à la demande, sans élargir le document initial du canvas. Voir [ADR 0008](decisions/0008-private-player-and-isolated-simulation.md).
