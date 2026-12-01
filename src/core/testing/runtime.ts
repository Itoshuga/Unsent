import { builtinRegistry } from "../blocks/builtins";
import type { BlockRegistry } from "../blocks/contracts";
import { prepareContent, type NarrativeContent } from "../engine/content";
import { decide, initialize } from "../engine/runtime";
import type {
  Command,
  InitializeOptions,
  NarrativeState,
} from "../engine/schema";
import type { Transition } from "../engine/events";
import type { Result } from "../shared/diagnostics";
import { linearStory, TEST_RELEASE_ID, TEST_RUN_ID } from "./story";

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.value;
}
export function testContent(
  input: unknown = linearStory(),
  registry: BlockRegistry = builtinRegistry,
): NarrativeContent {
  return unwrap(prepareContent(input, TEST_RELEASE_ID, registry));
}
export function start(
  content: NarrativeContent,
  overrides: Partial<InitializeOptions> = {},
): NarrativeState {
  return unwrap(
    initialize(content, {
      runId: TEST_RUN_ID,
      mode: "play",
      seed: 42,
      clock: { wallTimeMs: 1000, activeTimeMs: 0 },
      ...overrides,
    }),
  );
}
export function command(
  state: NarrativeState,
  fields: Record<string, unknown> = {},
): Command {
  return {
    type: "advance",
    ...(fields.type && fields.type !== "advance" ? {} : { maxSteps: 100 }),
    commandId: `cmd-${state.revision + 1}`,
    runId: state.runId,
    expectedRevision: state.revision,
    clock: {
      wallTimeMs: state.clock.wallTimeMs + 1,
      activeTimeMs: state.clock.activeTimeMs + 1,
    },
    ...fields,
  } as Command;
}
export function step(
  content: NarrativeContent,
  state: NarrativeState,
  fields: Record<string, unknown> = {},
): Transition {
  const result = decide(state, command(state, fields), content);
  if (result.kind !== "accepted") throw new Error(JSON.stringify(result));
  return result;
}
