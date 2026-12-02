# Contrat d’extension des blocs

Statut : registre métier et huit modules v1 implémentés en phase 2, complétés par `message.image` v1 en phase 5. Les modules sont écrits et revus par les mainteneurs ; les auteurs ne fournissent que des données JSON. Aucun exécutable fourni par une histoire.

## Frontières

`src/core/blocks/contracts.ts` est le contrat de référence. Un module dispose de `schema.ts`, `executor.ts`, `definition.ts`. `defineBlock` adapte une configuration typée à un `BlockModule` ; `createBlockRegistry` vérifie l’unicité de `(type, version)`. Le catalogue explicite est dans `builtins.ts`. Aucune découverte de code dynamique.

Le registre UI du Studio reste séparé : libellés, icône, nœud canvas, inspecteur et éventuel renderer Player. Aucun de ces éléments n’est requis pour exécuter un bloc logique et aucun import TSX n’existe dans le registre métier.

## Interface effective

```typescript
interface BlockDefinition<Config> {
  readonly type: string;
  readonly version: number;
  readonly category: "communication" | "logic" | "immersion" | "system";
  readonly schema: z.ZodType<Config>;
  ports(config: DeepReadonly<Config>): readonly Port[];
  validate(config: DeepReadonly<Config>, context: BlockValidationContext): readonly Diagnostic[];
  execute(config: DeepReadonly<Config>, context: BlockContext): BlockOutcome;
  resume?(config: DeepReadonly<Config>, context: BlockContext, input: ResumeInput): BlockOutcome;
}
```

Les noms référencent les types du fichier source. Le schéma parse une entrée JSON vérifiée ; sa sortie doit également être du JSON et est figée. Les ports dynamiques sont calculés depuis cette configuration et leurs IDs doivent être uniques. Chaque sortie requise est connectée une seule fois ; plusieurs entrées peuvent converger.

La validation métier consulte l’index de l’histoire : personnages, conversations, variables, appartenance des scènes et blocs. Un diagnostic porte code traduisible, gravité, chemin et adresse de bloc. L’interface de traduction sera construite avec le Studio ; pas de texte d’exception interne exposé au joueur.

Le contexte contient adresse, ID d’exécution, visite, variables immuables, personnage joueur, attente éventuelle et état du PRNG. Aucun stockage, horloge système ou API de présentation. Les délais sont des instructions, calculées par le moteur à partir de l’horloge de commande.

`BlockOutcome` contient des effets typés et `control` : `continue(portId)`, `jump(target)`, `wait(instruction)`, `finish(endingId)` ou `await-content(continuationId)`. Les formes du résultat sont validées à nouveau par le moteur, puis ses références et valeurs. Un port/cible/effet invalide ou une exception annule le lot. Voir [moteur](NARRATIVE_ENGINE.md).

Une attente de choix conserve les options réellement disponibles ; `resume` reçoit la réponse validée et ne réexécute pas les effets initiaux. Un délai conserve mode/durée et échéance ; le réveil prématuré est refusé. L’historique des choix et les messages sont attribués une seule fois par commande.

## Catalogue implémenté

| Type v1 | Configuration | Résultat |
| --- | --- | --- |
| `message.text` | `conversationId`, `senderId`, `text` | Message, port `next` |
| `choice` | Conversation, options `{id,text,condition?}` | Attente, réponse joueur, port d’option |
| `condition` | `expression` structurée | Port `true` ou `false` |
| `variable.set` | `reference`, `value` littérale ou variable | Mutation typée, `next` |
| `delay` | `durationMs`, `mode` (`elapsed`/`active`) | Attente, puis `next` au réveil |
| `scene.transition` | `target` qualifiée | Saut interscène/interchapitre |
| `story.end` | `endingId` | Fin, aucun port |
| `chapter.wait` | `continuationId` | État `awaiting-content`, aucun port |

Aucun bloc de choix n’est imposé. L’entrée est `entryPoint`/`entryBlockId`, sans bloc décoratif obligatoire. Une histoire peut ne définir aucune conversation si ses blocs n’en utilisent pas. Images, vocaux, notifications, applications et le reste du catalogue ne sont pas implémentés prématurément.

## Ajouter un bloc

1. Écrire schéma strict et exécuteur synchrone pur ; créer sa définition et ses ports/règles de références.
2. Enregistrer le module explicitement. Les tests de module mainteneur démontrent que cela ne demande aucune modification du moteur central.
3. Vérifier parcours normal, configuration invalide, erreur de résultat et reprise si attente ; la commande de reprise doit rester idempotente.
4. Ajouter sa contribution UI lorsque le bloc devient disponible aux auteurs, avec rendu accessible si nécessaire.
5. Lorsqu’une version existante change, conserver son lecteur ou ajouter une migration pure testée sur copie. Pas de migration fictive v0 : seuls des modules v1 existent actuellement.

Les valeurs par défaut d’édition relèveront de la contribution Studio ; le runtime refuse une configuration incomplète. Le moteur protège les cycles par un budget persistant. La validation structurelle actuelle vérifie entrées, références, configurations, types et connexions ; analyse globale d’accessibilité/composantes fortement connexes et diagnostics de publication détaillés restent prévus en phase 6. Le moteur ne prétend pas démontrer statiquement la terminaison d’une histoire ni sa qualité littéraire.

## Image livrée en phase 5

`message.image` possède son module métier et son éditeur Studio. Configuration : conversation, expéditeur, texte/légende, `assetId` et `altText`. Le registre contrôle participant et image existante ; l’événement `message.added` porte une pièce jointe image optionnelle, conservée dans la projection et la restauration. Le Player rend l’événement commun ; il ne réexécute pas la logique du bloc. Les anciennes configurations texte et checkpoints sans pièce jointe restent valides.
