# Modèle de données préliminaire

Statut : modèle conceptuel de référence. Seule la table applicative `profiles` et ses fonctions/triggers sont implémentés, avec RLS. Le 1 décembre 2026, à la demande du propriétaire, la migration `20261201000100_identity_foundation.sql` a été appliquée au projet Supabase existant `iwuzsagrzmyxnpcsapzt`, initialement sans table applicative ni migration. Auth et profils utilisent désormais ce backend hébergé ; les tests CI conservent une base locale isolée. Aucun nouveau projet ni table métier future n’a été créé. IndexedDB fournit les préférences locales, pas encore la progression ou la synchronisation. Voir [décision hébergement](decisions/0004-hosted-supabase-development.md).

## Agrégats et relations

```mermaid
erDiagram
  AUTH_USER ||--|| PROFILE : owns
  AUTH_USER ||--o{ STORY_MEMBER : participates
  STORY ||--o{ STORY_MEMBER : grants
  STORY ||--|| STORY_DRAFT : edits
  STORY_DRAFT ||--o{ DRAFT_CHAPTER : contains
  DRAFT_CHAPTER ||--o{ DRAFT_SCENE : contains
  DRAFT_SCENE ||--o| SCENE_LAYOUT : presents
  STORY ||--o{ ASSET : owns
  ASSET ||--o{ ASSET_VARIANT : freezes
  STORY ||--o{ RELEASE : publishes
  RELEASE ||--o{ RELEASE_SCENE : freezes
  RELEASE ||--o{ RELEASE_ASSET : retains
  ASSET_VARIANT ||--o{ RELEASE_ASSET : references
  RELEASE ||--o{ RUN : starts
  AUTH_USER ||--o{ RUN : plays
  RUN ||--o{ RUN_EVENT : records
  RUN ||--o{ RUN_SNAPSHOT : checkpoints
```

Le diagramme simplifie les entités de définition et de communauté listées ci-dessous. Tous les IDs de ligne principaux sont UUID ; les IDs internes au contenu restent stables à travers brouillons et releases.

## Tables proposées

| Table | Champs structurants | Intégrité et usage |
| --- | --- | --- |
| `auth.users` | Identité gérée par Supabase Auth | Aucune duplication de mot de passe ; table non exposée en profil public |
| `profiles` | `user_id`, `username`, nom affiché, bio, avatar | PK/FK utilisateur, username normalisé unique ; pas d’e-mail public |
| `user_preferences` | `user_id`, langue, thème, accessibilité | Privé ; payload borné et versionné |
| `stories` | `id`, propriétaire, titre de catalogue, `visibility`, release courante | Métadonnées publiques explicitement séparées des métadonnées de brouillon |
| `story_members` | `story_id`, `user_id`, rôle | Unique couple, rôles `owner/editor` anticipés ; premier périmètre propriétaire seul |
| `story_drafts` | `id`, `story_id`, `revision`, `format_version`, métadonnées/settings JSONB | Une ligne par histoire initialement ; révision globale pour commit cohérent |
| `draft_chapters` | `draft_id`, `chapter_id`, titre, `sort_order` | PK composite ; ordre éditorial non utilisé comme lien moteur |
| `draft_scenes` | `draft_id`, `scene_id`, `chapter_id`, `graph_json`, `graph_hash` | FK composite vers chapitre du même brouillon ; une scène = un graphe transactionnel |
| `scene_layouts` | `draft_id`, `scene_id`, révision, `layout_json` | FK vers scène ; distinct du hash métier |
| `draft_characters` | `draft_id`, `character_id`, définition | PK composite ; propriétés extensibles JSONB validées |
| `draft_conversations` | `draft_id`, `conversation_id`, titre, type | Participants dans `draft_conversation_members` avec FK composite vers personnage du même brouillon |
| `draft_variables` | `draft_id`, `variable_id`, portée, propriétaire, type, valeur initiale, config | Type/valeur et portée contrôlés ; propriétaire validé selon la portée |
| `assets` | `id`, `story_id`, auteur, rôle, état, provenance/licence, suppression demandée | Référence logique stable ; appartenance à l’histoire vérifiée |
| `asset_variants` | `id`, `asset_id`, hash, MIME, taille, dimensions/durée, clé d’objet | Objets immuables après validation ; clé privée, jamais choisie librement par client |
| `releases` | `id`, `story_id`, numéro, révision source, état de préparation, `access_status`, manifeste JSONB, hash, auteur/date | Unique `(story_id,number)` ; contenu ready immuable ; disponibilité/modération modifiable séparément |
| `release_scenes` | `release_id`, `scene_id`, `chapter_id`, graphe figé, hash | PK composite ; pas de nœud par ligne ni référence mutable vers un brouillon |
| `release_assets` | `release_id`, `asset_id`, `variant_id` | FKs vers variantes ; histoire correspondante contrôlée à la publication |
| `release_access_grants` | `release_id`, `user_id`, date d’expiration/révocation | Unique couple ; autorisation de test privé, sans droit de modifier l’histoire |
| `publication_requests` | `request_id`, histoire, révision source, résultat/erreurs | Idempotence des demandes et reprise des préparations |
| `runs` | `id`, `user_id`, histoire, release actuelle, `head_sequence`, statut, timestamps, parent éventuel | Joueur propriétaire ; release de la même histoire ; aucune simulation réelle ici |
| `run_events` | `run_id`, `sequence`, `event_id`, `command_id`, `release_id`, type/version, payload | PK `(run_id,sequence)` ; unique `(run_id,event_id)` ; payload borné |
| `run_snapshots` | `run_id`, `sequence`, `state_version`, hash, checkpoint JSONB | Unique `(run_id,sequence)` ; contient contrôle + projections ou références à leurs chunks immuables |
| `sync_receipts` | `run_id`, `batch_id`, hash requête, séquence de début/fin | Unique `(run_id,batch_id)` ; réponse idempotente après timeout |
| `draft_write_receipts` | `draft_id`, `command_id`, hash, révision résultante | Déduplication des sauvegardes de brouillon |
| `library_entries` | utilisateur, histoire, favori/à lire, dates | Unique `(user_id,story_id)` ; progression dérivée des parties, pas compteur exposant les branches |
| `ratings` | utilisateur, histoire, note | Unique couple ; contrainte de plage, aucune note fabriquée |
| `reports` | auteur, type cible, référence vérifiée, motif, statut | Table privée ; cible narrative ou profil validé par le service |
| `moderation_actions` | acteur, cible, action, motif, date | Écriture privilégiée auditée et append-only |

`draft_conversation_members` fait partie du schéma relationnel, même s’il est décrit dans la ligne de conversation. Les genres/tags et leur jointure au catalogue seront ajoutés en phase 7, avec index réellement utilisés. Les commentaires, paiements et statistiques détaillées ne sont pas introduits préventivement.

## Relationnel et JSONB

Les relations d’appartenance, droits, catalogue, versions et progression ont des colonnes et contraintes explicites. Le graphe d’une scène reste un document cohérent : types hétérogènes de blocs, transitions et configurations validées par le registre. Les scènes sont partitionnées logiquement, pas les messages d’auteur un par un en tables de blocs.

Les références internes au JSON ne sont pas protégées magiquement par une FK : validation systématique des graphes, références et actifs dans la transaction de publication. Les relations critiques hors JSON ont des FKs ; les relations intertenant utilisent des clés composites ou une vérification serveur transactionnelle empêchant de relier deux histoires par un ID fourni arbitrairement.

Une release privée prête est lisible par son propriétaire et les testeurs ayant un grant actif ; ces derniers ne deviennent pas des éditeurs. Les médias appliquent la même autorisation. `access_status` permet un retrait de version précis sans modifier le manifeste ; un blocage de modération prime sur un grant ou une ancienne partie. Les métadonnées publiques de `stories` sont copiées depuis une publication validée, jamais lues directement dans le brouillon en cours.

L’état de contrôle est petit. Les milliers de messages en partie sont des événements append-only et projections locales indexées ; ils ne sont pas réécrits dans `runs` à chaque message. Un snapshot peut être plus volumineux, mais reste périodique et indépendant des petits lots fréquents.

## Transactions et accès

- Sauvegarde d’auteur : verrouiller la révision du brouillon, comparer la révision attendue, valider l’ensemble de la commande, modifier les scènes/définitions concernées et enregistrer le reçu dans une transaction. Les mouvements purement graphiques utilisent la révision du layout et ne changent pas le graphe métier.
- Publication : les blobs/variantes sont prêts avant la transaction qui insère les scènes et références immuables puis rend la release disponible. La transaction revérifie l’appartenance, l’état des actifs et la révision capturée.
- Progression : verrouiller la ligne `runs`, vérifier reçu et séquence attendue, ajouter événements et reçu, avancer `head_sequence` atomiquement. Aucun appel client direct ne peut mettre à jour le head isolément.
- Snapshot distant : accepter seulement un checkpoint à une séquence déjà présente, avec version et hash valides ; ne jamais supprimer le journal sur simple demande client non vérifiée.

Fonctions SQL ciblées pour les opérations atomiques, privilèges minimaux et validation du contexte Auth. Les fonctions sont `SECURITY INVOKER` par défaut. Toute fonction privilégiée exceptionnelle exige droits d’exécution restreints, `search_path` fixé, contrôle de l’acteur et test d’accès transversal. Source technique : [fonctions de base de données Supabase](https://supabase.com/docs/guides/database/functions).

## Index, coûts et cycle de vie

Index initiaux : toutes les FKs consultées ; membres `(user_id,story_id)` ; catalogue `(visibility,published_at,id)` ; parties `(user_id,updated_at,id)` ; événements `(run_id,sequence)` ; snapshots `(run_id,sequence desc)` ; variantes par actif/hash ; signalements par statut/date. Pagination par curseur. Pas d’index GIN global sur tous les JSONB ; l’ajouter seulement pour une requête mesurée. Recherche initiale PostgreSQL plein texte/indices adaptés, pas de moteur externe.

Les suppressions de brouillons peuvent cascader vers leurs scènes/layouts, jamais vers les parties ou releases. Les variantes référencées sont en `RESTRICT` ; demande de suppression = marquage puis revue des références et des obligations de retrait. Compte supprimé : traiter Auth, préférences, progression, contenu d’auteur et attributions par une procédure documentée ; ne pas effacer en cascade tout contenu joué par d’autres sans politique validée. Les sauvegardes d’exploitation suivent une rétention bornée à définir avant mise en production.

Migrations SQL numérotées en Git, testées sur base locale et jeu synthétique isolé. Utiliser ajout → migration des données → bascule → retrait pour les changements cassants ; pas de rollback destructeur supposé sûr. Toute intervention destructive distante nécessite l’autorisation explicite prévue par `AGENTS.md`.

## Schéma effectivement livré en phase 3

Deux migrations ajoutent les brouillons privés et leurs images à la fondation profils existante. `stories` porte le propriétaire/état ; `story_drafts` porte métadonnées, paramètres, scène d’entrée et révision. `draft_chapters`, `draft_scenes`, `draft_characters`, `draft_conversations`, `draft_conversation_members` et `draft_variables` sont normalisés. Les graphes restent JSONB par scène. Les clés étrangères composées empêchent les références entre histoires ; les positions uniques et références joueur/scène sont différables pendant une transaction.

Les fonctions `save_story_draft` et `duplicate_story` utilisent un verrou transactionnel par propriétaire et des reçus `story_write_receipts`, avec empreinte de requête et comparaison de révision. Les écritures SQL directes sont révoquées aux rôles publics ; SELECT reste isolé par propriétaire. `load_story_draft` assemble un seul snapshot MVCC ; `list_owned_stories` utilise une pagination par `(updated_at,id)` et un index du propriétaire. La suppression passe par préparation puis finalisation contrôlée ; les reçus survivent à la suppression de leur histoire.

`media_objects` porte le hash propriétaire/fichier, ses dimensions/tailles, deux chemins générés et son état ; `story_assets` porte les métadonnées propres au récit et sa liaison. Les fonctions de réservation/finalisation et nettoyage sont exécutables uniquement par service_role. Les fonctions d’édition de métadonnées et de préparation de suppression utilisent le JWT utilisateur. Les références couverture/avatar sont vérifiées en différé ; les références narratives empêchent également le retrait d’une image. La duplication d’histoire copie les liaisons prêtes dans la même transaction, sans copier les octets.

Bucket `story-images` privé, autorisant uniquement les WebP traités. Politiques restrictives contre lecture anonyme et écritures directes, même si d’autres buckets obtiennent plus tard une politique permissive large. Aucun changement de brouillon n’affecte une release ou une sauvegarde publiée : ces tables n’existent pas encore. Le [bilan de phase 3](PHASE_3_REVIEW.md) décrit les limites d’exploitation et les preuves de recette.
