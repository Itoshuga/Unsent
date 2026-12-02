# Format narratif versionné

Statut : premier contrat exécuté `1.0.0`, implémenté en phase 2 dans `src/core/story` et testé avec des fixtures originales. Ce format interne n’est pas encore une release publiée ni un système d’import/export produit. Toute évolution incompatible devra recevoir sa version et une migration explicite dès que des données réelles seront conservées. Voir [moteur](NARRATIVE_ENGINE.md) et [blocs](BLOCK_SYSTEM.md).

## Séparations et identifiants

Trois représentations :

1. **Document d’auteur** : métadonnées et définitions globales, index de chapitres/scènes ; chaque scène contient un graphe métier. Révision monotone du brouillon.
2. **Document de présentation** : positions, viewport, groupes et annotations du Studio par scène ; version de layout propre et révision commune du brouillon, aucune influence des coordonnées sur l’exécution.
3. **Release** : manifeste immuable et scènes immuables adressées par hash ; produit à partir d’une révision validée. Pas de positions, état du Studio ou donnée privée d’auteur.

Les objets persistés principaux (`storyId`, `releaseId`, `runId`, identités) ont des UUID attribués une fois. Les IDs internes de chapitre, scène, bloc, port, personnage, conversation et variable sont des chaînes opaques stables, uniques dans leur portée et jamais recalculées depuis un titre ou un index. Le créateur voit des libellés, pas ces IDs. Dupliquer remappe les références internes ; renommer ou réordonner ne change pas un ID. Un port de choix porte l’ID du choix, pas sa position dans la liste.

## Enveloppe d’un document d’auteur

| Champ | Contrat initial |
| --- | --- |
| `formatVersion` | Semver du format de contenu, initialement `1.0.0` |
| `storyId`, `draftRevision` | UUID de l’histoire ; entier croissant contrôlé par la sauvegarde |
| `metadata` | Titre, synopsis, description en texte, langue BCP 47, genres, tags, classification interne, avertissements, couverture facultative |
| `settings` | Personnage joueur, applications activées, thème sémantique autorisé, vitesse narrative par défaut |
| `characters` | Définitions initiales, champs narratifs facultatifs ; avatar par `assetId` |
| `conversations` | ID, libellé, type privé/groupe, participants par référence |
| `variables` | ID, nom, type, portée et valeur initiale validée |
| `assets` | Phase 2 : `id`, `mimeType`, `label?` ; rôle, variantes, hashes et métadonnées seront ajoutés avec la chaîne média versionnée |
| `chapters` | IDs, ordre éditorial, titres et index des scènes |
| `entryPoint` | `chapterId`, `sceneId`, `blockId`, tous existants |

Le document logique peut être chargé par morceaux ; cet objet ne prescrit pas de charger tous les graphes en mémoire ni de tout stocker dans un unique JSONB. Les champs privés d’auteur et les permissions relèvent des tables relationnelles.

Le lecteur actuel valide un document complet en mémoire, avec compilation des scènes à la demande. Les représentations layout et manifeste de release ci-dessous décrivent les contrats cibles des phases 4/6, pas des adaptateurs déjà opérationnels. Les schémas sont stricts : un champ inconnu est refusé. Les définitions initiales de personnage sont limitées à `id`, `displayName`, `avatarAssetId?` ; conversation à `id`, `title`, `kind`, `participantIds`. La gestion enrichie appartient à la phase 3. La langue est une chaîne bornée ; normalisation BCP 47 et référentiels éditoriaux restent à valider avec les formulaires d’histoire.

## Graphe de scène et layout

Un graphe possède `sceneId`, `entryBlockId`, `blocks` et `edges`. Un bloc possède `id`, `type`, `version` entier et `config` validé par le module de ce type. Une connexion possède un ID, `fromBlockId`, `fromPortId`, `toBlockId` : elle reste dans la scène. Les transitions interscènes et interchapitres sont des blocs explicites avec cible qualifiée ; le moteur valide que la scène appartient au chapitre annoncé.

Chaque sortie de contrôle accepte au plus une connexion. Un branchement utilise plusieurs ports nommés. Une fusion permet plusieurs entrées dans le même bloc ; elle ne duplique pas le token d’exécution. Le premier moteur n’introduit pas de fork/join parallèle implicite. Plusieurs conversations restent disponibles et alimentées indépendamment de la conversation ouverte.

Layout séparé : `layoutVersion`, `sceneId`, `positions` indexées par `blockId`, groupes, commentaires et viewport. Une absence de layout déclenche une disposition par défaut dans le Studio. Déplacer un bloc ne change ni son hash métier ni le chemin d’exécution. L’ordre visuel n’est jamais l’ordre d’exécution.

## Exemple complet minimal d’auteur

Cette histoire linéaire illustre qu’aucun choix n’est imposé. Les champs facultatifs sont omis et les chapitres sont embarqués uniquement pour la lisibilité de l’exemple.

```json
{
  "formatVersion": "1.0.0",
  "storyId": "00000000-0000-4000-8000-000000000001",
  "draftRevision": 1,
  "metadata": {
    "title": "Signal de nuit",
    "synopsis": "Un contact écrit après la fermeture de la station.",
    "description": "Une courte fiction originale de validation.",
    "language": "fr-FR",
    "genres": ["mystery"],
    "tags": [],
    "ageRating": "unrated",
    "contentWarnings": []
  },
  "settings": {
    "playerCharacterId": "player",
    "enabledApps": ["messages", "contacts", "notifications", "settings"],
    "themeId": "default",
    "defaultPacing": "standard"
  },
  "characters": [
    { "id": "player", "displayName": "Vous" },
    { "id": "lea", "displayName": "Léa" }
  ],
  "conversations": [
    { "id": "lea-chat", "title": "Léa", "kind": "private", "participantIds": ["player", "lea"] }
  ],
  "variables": [],
  "assets": [],
  "entryPoint": { "chapterId": "chapter-1", "sceneId": "station", "blockId": "arrival" },
  "chapters": [
    {
      "id": "chapter-1",
      "title": "La station",
      "order": 0,
      "scenes": [
        {
          "id": "station",
          "title": "Le premier signal",
          "graph": {
            "sceneId": "station",
            "entryBlockId": "arrival",
            "blocks": [
              { "id": "arrival", "type": "message.text", "version": 1, "config": { "conversationId": "lea-chat", "senderId": "lea", "text": "Tu es encore là ?" } },
              { "id": "silence", "type": "delay", "version": 1, "config": { "durationMs": 1200, "mode": "elapsed" } },
              { "id": "last-message", "type": "message.text", "version": 1, "config": { "conversationId": "lea-chat", "senderId": "lea", "text": "J’ai trouvé quelque chose." } },
              { "id": "ending", "type": "story.end", "version": 1, "config": { "endingId": "first-signal" } }
            ],
            "edges": [
              { "id": "e1", "fromBlockId": "arrival", "fromPortId": "next", "toBlockId": "silence" },
              { "id": "e2", "fromBlockId": "silence", "fromPortId": "next", "toBlockId": "last-message" },
              { "id": "e3", "fromBlockId": "last-message", "fromPortId": "next", "toBlockId": "ending" }
            ]
          }
        }
      ]
    }
  ]
}
```

## Variables et expressions

Types initiaux : booléen, entier signé sûr, décimal fini, texte de longueur bornée et enum à valeurs déclarées. Valeurs JSON uniquement ; pas de `NaN`, `Infinity`, date objet ou `undefined`. Les décimaux ne servent pas à des calculs financiers et les comparaisons sont sans conversion implicite. Les listes sont différées jusqu’à des opérateurs et limites explicitement définis.

Une référence comprend `scope` (`global`, `character`, `scene`), `variableId` et `ownerId` pour les portées locales. Les globales et personnages survivent aux transitions. Les variables de scène sont créées à l’entrée et libérées à la sortie ; une réentrée les réinitialise. Une donnée devant survivre utilise une portée globale ou personnage. Ce comportement sera visible dans l’éditeur.

Grammaire de condition : littéral typé, référence, comparaison `eq/ne/gt/gte/lt/lte`, combinaison `all/any/not`. `all/any` exigent une liste non vide. Ordre uniquement sur nombres compatibles ; égalité même type ; pas d’accès libre à une propriété JS. Exemple :

```json
{
  "op": "gte",
  "left": { "kind": "variable", "scope": "global", "variableId": "trust" },
  "right": { "kind": "literal", "valueType": "integer", "value": 60 }
}
```

Le validateur rejette les variables absentes, types incompatibles et structures au-delà des limites. Limites exécutées : 16 niveaux et 100 termes par expression ; 8 000 caractères par message ; 20 000 blocs et 100 000 connexions par scène. Une garde JSON transversale refuse cycles, accesseurs, prototypes non ordinaires, clés réservées, valeurs non finies, tableaux creux, profondeur supérieure à 64 et plus d’un million de valeurs. Ces limites de sécurité doivent être mesurées sur les futurs imports et ne tronquent jamais le contenu silencieusement.

## Release et compatibilité

Un manifeste de release ajoute `releaseId`, numéro éditorial, `engineCompatibility` (majeure et mineure minimales supportées), index immuable des chapitres/scènes (`sceneId`, `chapterId`, `contentHash`, taille), versions de blocs requises et références d’actifs retenus. Les définitions globales sont figées dans le manifeste. Les graphes sont chargés par scène, vérifiés et validés avant leur première exécution.

Le compilateur produit une sérialisation canonique documentée avant implémentation : clés d’objet triées, tableaux dans l’ordre sémantique, nombres JSON finis, UTF-8 ; SHA-256 calculé par l’adaptateur. Le hash identifie des octets validés ; il ne remplace ni les permissions ni une signature de confiance. La provenance est le serveur autorisé, pas un JSON importé qui se prétend publié.

Versions indépendantes : format de contenu, version de configuration de chaque bloc, release éditoriale, version d’état moteur et schéma de base. Une évolution de présentation ne migre pas une partie. Une majeure inconnue, un bloc absent ou une compatibilité moteur non satisfaite bloque le chargement avec diagnostic lisible ; aucune suppression silencieuse de champ ou de bloc.

Les migrations doivent être explicites, pures et testées sur copie. Un changement de format d’auteur ne doit pas modifier une release existante. Les anciennes lectures demeureront supportées ou une migration contrôlée sera proposée. La baseline `1.0.0` est maintenant testée pour le premier moteur ; les compléments du document d’auteur et le manifeste devront rester explicitement versionnés. Aucun ancien lecteur n’est retiré silencieusement.

## Extension compatible de phase 5

Le module `message.image` v1 utilise le format de bloc ouvert existant, avec ressource privée et alternative textuelle. Un message du checkpoint peut porter une pièce jointe image optionnelle ; l’absence de ce champ conserve la compatibilité des messages texte. Les versions inconnues restent refusées, sans migration silencieuse. Les copies locales du Player conservent leur document validé et leur identifiant de snapshot ; elles ne constituent pas une release publiée.
