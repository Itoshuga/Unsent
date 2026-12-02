import type { z } from "zod";
import type { BlockAddress, Diagnostic, Result } from "../shared/diagnostics";
import type { DeepReadonly } from "../shared/json";
import type { StoryIndex, NarrativeBlock } from "../story/schema";
import type {
  Primitive,
  VariableReference,
  VariableValues,
} from "../story/variables";

export type BlockEffect =
  | { readonly type: "conversation.opened"; readonly conversationId: string }
  | {
      readonly type: "message.added";
      readonly conversationId: string;
      readonly senderId: string;
      readonly text: string;
      readonly attachment?:
        | {
            readonly kind: "image";
            readonly assetId: string;
            readonly altText: string;
          }
        | undefined;
    }
  | {
      readonly type: "variable.changed";
      readonly reference: VariableReference;
      readonly value: Primitive;
    }
  | {
      readonly type: "choice.selected";
      readonly waitId: string;
      readonly optionId: string;
    }
  | {
      readonly type: "random.drawn";
      readonly previousState: number;
      readonly nextState: number;
      readonly value: number;
    };

export type WaitInstruction =
  | {
      readonly kind: "choice";
      readonly conversationId: string;
      readonly options: readonly {
        readonly id: string;
        readonly text: string;
      }[];
    }
  | {
      readonly kind: "delay";
      readonly durationMs: number;
      readonly mode: "elapsed" | "active";
    };

export type PendingWait = DeepReadonly<{
  id: string;
  address: BlockAddress;
  executionId: string;
  instruction: WaitInstruction;
  dueAt: number | null;
}>;
export type ResumeInput =
  | { readonly kind: "choice"; readonly optionId: string }
  | { readonly kind: "delay" };
export type Control =
  | { readonly kind: "continue"; readonly portId: string }
  | { readonly kind: "jump"; readonly target: BlockAddress }
  | { readonly kind: "wait"; readonly instruction: WaitInstruction }
  | { readonly kind: "finish"; readonly endingId: string }
  | { readonly kind: "await-content"; readonly continuationId: string };

export interface BlockOutcome {
  readonly effects: readonly BlockEffect[];
  readonly control: Control;
}
export interface BlockContext {
  readonly address: BlockAddress;
  readonly executionId: string;
  readonly visit: number;
  readonly variables: VariableValues;
  readonly activeConversationId: string | null;
  readonly playerCharacterId: string;
  readonly wait: PendingWait | null;
  readonly randomState: number;
}
export interface BlockValidationContext {
  readonly address: BlockAddress;
  readonly story: StoryIndex;
}
export interface Port {
  readonly id: string;
  readonly required: boolean;
}
export interface BlockDefinition<Config> {
  readonly type: string;
  readonly version: number;
  readonly category: "communication" | "logic" | "immersion" | "system";
  readonly schema: z.ZodType<Config>;
  ports(config: DeepReadonly<Config>): readonly Port[];
  draftPorts?(input: unknown): readonly Port[];
  validate(
    config: DeepReadonly<Config>,
    context: BlockValidationContext,
  ): readonly Diagnostic[];
  execute(config: DeepReadonly<Config>, context: BlockContext): BlockOutcome;
  resume?(
    config: DeepReadonly<Config>,
    context: BlockContext,
    input: ResumeInput,
  ): BlockOutcome;
}
export interface PreparedBlock {
  readonly ports: readonly Port[];
  validate(context: BlockValidationContext): readonly Diagnostic[];
  execute(context: BlockContext): BlockOutcome;
  resume(context: BlockContext, input: ResumeInput): BlockOutcome;
}
export interface BlockModule {
  readonly type: string;
  readonly version: number;
  readonly category: BlockDefinition<unknown>["category"];
  prepare(input: unknown): Result<PreparedBlock>;
  draftPorts(input: unknown): readonly Port[];
}
export interface BlockRegistry {
  readonly modules: readonly Pick<
    BlockModule,
    "type" | "version" | "category"
  >[];
  prepare(block: NarrativeBlock): Result<PreparedBlock>;
  draftPorts(block: NarrativeBlock): readonly Port[];
}
