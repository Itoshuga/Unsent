# Contrat d’extension des blocs

Statut : proposition d’interface, sans implémentation. Les modules sont écrits et revus par les mainteneurs ; les auteurs configurent des données et ne fournissent aucun exécutable.

## Deux registres séparés

Le registre **métier** expose définition, schéma, ports, vérifications de références, exécuteur et migrations. Le registre **UI** expose libellés traduits, icône, nœud canvas, inspecteur et éventuel renderer Player. Le lien est `(type, version)` ; un import du registre métier ne doit jamais tirer du TSX.

Un manifeste d’enregistrement explicite vérifie l’unicité des types/versions au démarrage. Pas de découverte dynamique de code provenant d’une histoire. Une nouvelle version de configuration doit conserver son lecteur ou fournir une migration ; une release précise la version exécutée.

## Interface proposée

L’extrait suivant exprime le contrat TypeScript envisagé, sans constituer un fichier source ni tous les types du projet.

```typescript
type JsonValue = null | boolean | number | string | JsonValue[] |
  { readonly [key: string]: JsonValue };

type BlockAddress = Readonly<{
  chapterId: string;
  sceneId: string;
  blockId: string;
}>;

type Diagnostic = Readonly<{
  code: string;
  severity: "error" | "warning";
  address?: BlockAddress;
  path: readonly (string | number)[];
  messageKey: string;
}>;

type Port = Readonly<{
  id: string;
  required: boolean;
  cardinality: "one";
}>;

type Control =
  | { kind: "continue"; portId: string }
  | { kind: "jump"; target: BlockAddress }
  | { kind: "wait"; wait: WaitRequest }
  | { kind: "finish"; endingId: string }
  | { kind: "await-content"; continuationId: string };

interface BlockDefinition<Config extends JsonValue> {
  readonly type: string;
  readonly version: number;
  readonly category: "communication" | "immersion" | "logic" | "system";
  defaults(): Config;
  parse(input: unknown): ParseResult<Config>;
  ports(config: Config): readonly Port[];
  validate(config: Config, story: ReadonlyStoryIndex): readonly Diagnostic[];
  execute(config: Config, context: ReadonlyExecutionContext): ExecutionResult;
  resume?(config: Config, context: ReadonlyExecutionContext,
    input: ValidatedResumeInput): ExecutionResult;
  migrate?(fromVersion: number, input: unknown): ParseResult<Config>;
}
```

`ParseResult<T>` est soit `{ok:true,value:T}`, soit `{ok:false,diagnostics:Diagnostic[]}`. Les résultats ne renvoient jamais des exceptions destinées à l’interface ; une exception inattendue est capturée à la frontière moteur et produit une erreur diagnostiquée.

`ReadonlyStoryIndex` donne accès aux définitions et références autorisées. `ReadonlyExecutionContext` contient adresse, compteur de visite, vues immuables des variables/conversations, ID d’exécution et contexte d’horloge déjà injecté ; aucun accès libre au stockage ou à l’environnement.

`ExecutionResult` contient une liste ordonnée de propositions d’événements, une directive `Control` et, si besoin, une demande de tirage déterministe. Le moteur valide et attribue IDs et séquences aux événements puis applique le reducer central. Un bloc ne mute ni l’état ni le journal. Les événements (`message.added`, `variable.changed`, etc.) appartiennent à un catalogue typé versionné ; `JsonValue` définit la sérialisation, pas une permission d’émettre n’importe quel événement.

`WaitRequest` décrit une attente de délai, choix ou action : ID déterministe, token, adresse, état de reprise JSON, actions permises, éventuelle échéance absolue et politique d’expiration. Le moteur persiste cette attente avant de suspendre. `ValidatedResumeInput` porte l’ID d’attente et une réponse validée par le schéma du bloc ; une réponse pour une autre attente est rejetée. Le moteur ne rappelle pas `execute` pour reprendre un bloc en attente : il invoque `resume`, ce qui évite de réémettre les effets initiaux.

## Invariants d’exécution

- Exécution synchrone et bornée : aucune Promise réseau, timer, `Date.now()`, `Math.random()`, DOM ou accès à une clé API dans un exécuteur.
- Le schéma vérifie la forme ; la validation métier vérifie références, types et ports. Ces étapes sont distinctes et réutilisées côté serveur.
- Le moteur contrôle les compteurs de visite, IDs d’événements, budget d’exécution et files d’attente. Une boucle autorisée produit de nouvelles visites, pas les mêmes IDs de messages.
- Un port de sortie inconnu, une cible invalide ou un événement interdit produit une erreur localisée et stoppe la transition avant commit.
- Les sorties dynamiques des choix sont des IDs stables. Un choix doit proposer au moins une option disponible ; l’absence de choix valide est une erreur, pas une attente infinie.
- Le moteur orchestre le hasard : algorithme et état de générateur versionnés, tirage et nouvel état inclus dans la transition atomique. Un bloc ne génère pas sa propre source d’aléatoire.

## Premier catalogue nécessaire

| Type | Configuration métier | Contrôle / événements |
| --- | --- | --- |
| `message.text` v1 | Conversation, expéditeur, texte | `message.added`, puis `next` |
| `message.image` v1 | Conversation, expéditeur, `assetId`, alternative textuelle | `message.added` + média débloqué, `next` |
| `message.voice` v1 | Conversation, expéditeur, `assetId`, transcription | Même journal ; le bloc n’attend pas la fin de la lecture audio |
| `choice` v1 | Conversation, options stables et textes ; conditions facultatives | Attente ; réponse joueur et port de l’option choisie |
| `condition` v1 | Expression structurée | Port `true` ou `false`, aucune UI Player obligatoire |
| `variable.set` v1 | Référence, valeur typée | `variable.changed`, `next` |
| `delay` v1 | Durée, mode `elapsed` ou `active` | Attente persistée ; reprise unique vers `next` |
| `notification` v1 | Application fictive, titre, texte, référence autorisée | `notification.created`, `next` |
| `scene.transition` v1 | Cible qualifiée | Sortie explicite de scène et entrée ciblée |
| `story.end` v1 | ID stable de fin | Fin durable ; aucun port |
| `chapter.wait` v1 | ID stable de continuation | État `awaiting-content` ; extension future contrôlée |

L’entrée est définie par `entryPoint`/`entryBlockId` : un bloc décoratif « début » n’est pas obligatoire. Les contacts initiaux proviennent des personnages/conversations ; les ajouts narratifs de contacts seront un futur module. Les indicateurs de saisie initiaux sont une présentation du délai, restaurable et désactivable, sans second moteur caché.

La phase 2 commence par texte, choix, condition, variable, délai, transition et fin ; images/vocaux/notification suivent leur chaîne média et UI dans les phases prévues. Le registre n’implémente pas tout le catalogue de la vision à l’avance.

## Validation et extension

Ajouter un module exige exemples valides/invalides, tests de reprise/idempotence, validation de références, migrations si version existante et contrat de rendu accessible lorsque visible. Un bloc logique n’a ni renderer ni effet visuel imposé. Le registre UI est complet seulement pour les fonctionnalités réellement accessibles dans le Studio.

La validation de graphe calcule accessibilité et composantes fortement connexes : boucle sans sortie et sans attente bloquante rejetée ; boucle conditionnelle potentiellement légitime signalée et protégée à l’exécution. Les diagnostics incluent scène/bloc/chemin et permettent de sélectionner l’erreur depuis le Studio.
