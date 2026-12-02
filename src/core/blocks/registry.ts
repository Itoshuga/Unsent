import { diagnostic } from "../shared/diagnostics";
import { identifierSchema } from "../story/identifiers";
import type { BlockModule, BlockRegistry, PreparedBlock } from "./contracts";
import type { NarrativeBlock } from "../story/schema";
import type { Result } from "../shared/diagnostics";

export function createBlockRegistry(
  modules: readonly BlockModule[],
): BlockRegistry {
  const index = new Map<string, BlockModule>();
  for (const blockModule of modules) {
    if (
      !identifierSchema.safeParse(blockModule.type).success ||
      !Number.isSafeInteger(blockModule.version) ||
      blockModule.version < 1
    )
      throw new Error("Invalid block registration.");
    const key = `${blockModule.type}@${blockModule.version}`;
    if (index.has(key)) throw new Error(`Duplicate block registration: ${key}`);
    index.set(key, blockModule);
  }
  return Object.freeze({
    modules: Object.freeze(
      modules.map(({ type, version, category }) =>
        Object.freeze({ type, version, category }),
      ),
    ),
    draftPorts(block: NarrativeBlock) {
      return (
        index.get(`${block.type}@${block.version}`)?.draftPorts(block.config) ??
        []
      );
    },
    prepare(block: NarrativeBlock): Result<PreparedBlock> {
      const blockModule = index.get(`${block.type}@${block.version}`);
      return blockModule
        ? blockModule.prepare(block.config)
        : { ok: false, diagnostics: [diagnostic("block.unsupported_version")] };
    },
  });
}
