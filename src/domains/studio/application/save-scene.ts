import { StoryFault } from "@/domains/stories/model/faults";
import { parseData } from "@/core/shared/json";
import { saveSceneSchema } from "../model/schema";
import { validateSceneDocument } from "../model/validation";
import type { SceneRepository } from "../ports/scene-repository";
export async function saveScene(
  repository: SceneRepository,
  storyId: string,
  sceneId: string,
  input: unknown,
  hash: (input: unknown) => string,
) {
  const parsed = parseData(saveSceneSchema, input);
  if (!parsed.ok) throw new StoryFault("invalid");
  const request = parsed.value;
  const identity = hash({ storyId, sceneId, ...request });
  // An acknowledged retry must not be revalidated against a newer context.
  const receipt = await repository.receipt(
    request.commandId,
    storyId,
    sceneId,
    identity,
  );
  if (receipt) return receipt;
  const source = await repository.load(storyId, sceneId);
  if (!source) throw new StoryFault("not_found");
  if (source.context.revision !== request.expectedRevision)
    throw new StoryFault("conflict");
  const checked = validateSceneDocument(
    { graph: request.graph ?? source.scene.graph, layout: request.layout },
    source,
  );
  if (!checked.ok)
    throw new StoryFault(
      checked.diagnostics.some((d) => d.code === "studio.incoming_reference")
        ? "referenced"
        : "invalid",
    );
  return repository.save(storyId, sceneId, request, identity);
}
