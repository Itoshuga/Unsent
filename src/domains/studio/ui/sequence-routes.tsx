import { ArrowRight, CornerDownRight, ListTree, Plus } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { StudioGraph, StudioScene } from "../model/schema";
import type { sequencePath } from "../model/projection";
import type { ports } from "../model/commands";
import { blockLabel, portLabel } from "./labels";
import { studioCopy } from "./copy";
import { sequenceCopy } from "./sequence-copy";

export function SequenceRoutes({
  locale,
  last,
  path,
  source,
  edges,
  nodes,
  outputs,
  follow,
  onInsert,
  onMessage,
}: {
  locale: Locale;
  source: StudioScene;
  last: DraftBlock;
  path: ReturnType<typeof sequencePath>;
  edges: StudioGraph["edges"];
  nodes: ReadonlyMap<string, DraftBlock>;
  outputs: ReturnType<typeof ports>;
  follow: (id: string, newPath?: boolean) => void;
  onInsert: (id: string, port: string) => void;
  onMessage: (id: string, port: string) => void;
}) {
  const t = studioCopy(locale);
  const s = sequenceCopy(locale);
  return (
    <div className="sequence-next">
      {path.stop === "branch" && (
        <section className="sequence-routes">
          <h3>
            <ListTree size={17} />
            {s.branches}
          </h3>
          {outputs.map((port) => {
            const edge = edges.find(
              (e) => e.fromBlockId === last.id && e.fromPortId === port.id,
            );
            const next = edge ? nodes.get(edge.toBlockId) : undefined;
            return (
              <button
                key={port.id}
                type="button"
                className="sequence-route"
                onClick={() =>
                  edge ? follow(edge.toBlockId) : onInsert(last.id, port.id)
                }
              >
                <CornerDownRight size={16} />
                <span>
                  <strong>{portLabel(last, port.id, locale)}</strong>
                  <small>
                    {next ? blockLabel(next, source, locale) : s.addFirst}
                  </small>
                </span>
                {edge ? <ArrowRight size={16} /> : <Plus size={16} />}
              </button>
            );
          })}
        </section>
      )}
      {path.continuation && (
        <button
          type="button"
          className="sequence-route"
          onClick={() => {
            const id = path.continuation!;
            if (path.stop === "cycle") {
              follow(id, true);
            } else follow(id);
          }}
        >
          <CornerDownRight size={16} />
          <span>
            <strong>{path.stop === "cycle" ? t.loop : t.merge}</strong>
            <small>{t.more}</small>
          </span>
          <ArrowRight size={16} />
        </button>
      )}
      {path.stop === "end" && outputs.length === 1 && (
        <button
          type="button"
          className="sequence-continue-message"
          onClick={() => onMessage(last.id, outputs[0]!.id)}
        >
          <Plus size={17} />
          {s.nextMessage}
        </button>
      )}
    </div>
  );
}
