import { X, Plus, Unplug } from "lucide-react";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { StudioScene, SceneDocument } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import type { Locale } from "@/i18n/locales";
import { studioCopy } from "./copy";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel, portLabel } from "./labels";
import { Field } from "./blocks/shared";
import { BlockSelect } from "./block-select";
import { BlockFields, type BlockEditing } from "./block-fields";
export function Inspector({
  block,
  source,
  document,
  locale,
  editing,
  onCancel,
  onCommand,
  onInsert,
  header = true,
}: {
  header?: boolean;
  block: DraftBlock | undefined;
  source: StudioScene;
  document: SceneDocument;
  locale: Locale;
  editing: BlockEditing;
  onCancel: () => void;
  onCommand: (command: StudioCommand) => void;
  onInsert: (blockId: string, portId: string) => void;
}) {
  const t = studioCopy(locale),
    w = studioPreferencesCopy(locale),
    contribution = blockContribution(block?.type ?? "");
  return (
    <>
      {header && (
        <div className="studio-panel-heading">
          <div>
            <p className="studio-overline">{w.editor}</p>
            <h2>{contribution?.title(locale) ?? t.properties}</h2>
          </div>
          <button
            className="studio-icon"
            type="button"
            aria-label={t.close}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {block ? (
        <BlockFields
          block={block}
          source={source}
          locale={locale}
          editing={editing}
        />
      ) : (
        <p className="studio-hint">{t.inspectorEmpty}</p>
      )}
      {block && (
        <details className="studio-block-identity">
          <summary>{t.block} · ID</summary>
          <Field label={`${t.block} ID`}>
            <input
              readOnly
              value={block.id}
              onFocus={(e) => e.currentTarget.select()}
            />
          </Field>
        </details>
      )}
      {block && (
        <section className="studio-connections">
          <h3>{t.connections}</h3>
          <button
            className="studio-text-button"
            onClick={() => onCommand({ type: "entry", blockId: block.id })}
            disabled={document.graph.entryBlockId === block.id}
          >
            {t.entry}
          </button>
          {ports(block).map((port) => {
            const edge = document.graph.edges.find(
              (e) => e.fromBlockId === block.id && e.fromPortId === port.id,
            );
            return (
              <div className="studio-port-editor" key={port.id}>
                <h4>{portLabel(block, port.id, locale)}</h4>
                {edge ? (
                  <div className="studio-connected">
                    <span>
                      {blockLabel(
                        document.graph.blocks.find(
                          (b) => b.id === edge.toBlockId,
                        )!,
                        source,
                        locale,
                      )}
                    </span>
                    <button
                      className="studio-icon"
                      aria-label={`${t.disconnect} · ${portLabel(block, port.id, locale)}`}
                      onClick={() =>
                        onCommand({ type: "disconnect", edgeId: edge.id })
                      }
                    >
                      <Unplug size={18} />
                    </button>
                  </div>
                ) : (
                  <BlockSelect
                    label={`${t.target} · ${portLabel(block, port.id, locale)}`}
                    value=""
                    options={document.graph.blocks.map((b) => ({
                      id: b.id,
                      label: blockLabel(b, source, locale),
                    }))}
                    locale={locale}
                    onChange={(target) => {
                      if (target)
                        onCommand({
                          type: "connect",
                          source: block.id,
                          port: port.id,
                          target,
                        });
                    }}
                  />
                )}
                <button
                  className="studio-text-button"
                  onClick={() => onInsert(block.id, port.id)}
                >
                  <Plus size={14} />
                  {t.insertAfter}
                </button>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
