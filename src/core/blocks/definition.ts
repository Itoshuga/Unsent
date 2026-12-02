import { diagnostic, NarrativeFault } from "../shared/diagnostics";
import { freezeData, parseData } from "../shared/json";
import type { BlockDefinition, BlockModule } from "./contracts";

export function defineBlock<Config>(
  definition: BlockDefinition<Config>,
): BlockModule {
  return Object.freeze({
    type: definition.type,
    version: definition.version,
    category: definition.category,
    draftPorts: (input: unknown) => definition.draftPorts?.(input) ?? [],
    prepare(input: unknown) {
      const parsed = parseData(definition.schema, input);
      if (!parsed.ok)
        return {
          ok: false as const,
          diagnostics: parsed.diagnostics.map((issue) => ({
            ...issue,
            code: "block.config_invalid",
          })),
        };
      const config = freezeData(parsed.value);
      const ports = freezeData([...definition.ports(config)]);
      if (new Set(ports.map((port) => port.id)).size !== ports.length)
        return {
          ok: false as const,
          diagnostics: [diagnostic("block.duplicate_port")],
        };
      return {
        ok: true as const,
        value: Object.freeze({
          ports,
          validate: (
            context: Parameters<
              NonNullable<BlockDefinition<Config>["validate"]>
            >[1],
          ) => definition.validate(config, context),
          execute: (
            context: Parameters<BlockDefinition<Config>["execute"]>[1],
          ) => definition.execute(config, context),
          resume: (
            context: Parameters<BlockDefinition<Config>["execute"]>[1],
            input: Parameters<
              NonNullable<BlockDefinition<Config>["resume"]>
            >[2],
          ) => {
            if (!definition.resume)
              throw new NarrativeFault("block.cannot_resume");
            return definition.resume(config, context, input);
          },
        }),
      };
    },
  });
}
