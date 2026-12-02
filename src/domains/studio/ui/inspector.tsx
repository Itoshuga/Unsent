import { useState } from "react";
import { X, Plus, Unplug } from "lucide-react";
import type { JsonValue } from "@/core/shared/json";
import type { NarrativeBlock } from "@/core/story/schema";
import type { StudioScene, SceneDocument } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import type { Locale } from "@/i18n/locales";
import { studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel, portLabel } from "./labels";
import { Field } from "./blocks/shared";
import { BlockSelect } from "./block-select";
import type { ImageUploadHandler } from "./blocks/shared";
export interface BlockDraft {
  id: string;
  type: string;
  position: { x: number; y: number };
  after?: { blockId: string; portId: string } | undefined;
}
export function Inspector({
  block,
  creation,
  source,
  document,
  locale,
  onApply,
  onDirty,
  onCancel,
  onCommand,
  onInsert,
  uploadImage,
  importingImage = false,
}: {
  block: NarrativeBlock | undefined;
  creation: BlockDraft | null;
  source: StudioScene;
  document: SceneDocument;
  locale: Locale;
  onApply: (block: NarrativeBlock) => boolean;
  onDirty: (value: JsonValue | null) => void;
  onCancel: () => void;
  onCommand: (command: StudioCommand) => void;
  onInsert: (blockId: string, portId: string) => void;
  uploadImage?: ImageUploadHandler;
  importingImage?: boolean;
}) {
  const t = studioCopy(locale),
    type = creation?.type ?? block?.type ?? "",
    contribution = blockContribution(type);
  const [config, setConfig] = useState<JsonValue>(() =>
    block
      ? (JSON.parse(JSON.stringify(block.config)) as JsonValue)
      : (contribution?.defaults(source) ?? {}),
  );
  const [dirty, setDirty] = useState(false);
  const [imagePending, setImagePending] = useState(false);
  if (!contribution)
    return (
      <div className="inspector-empty">
        <div className="studio-panel-heading">
          <h2>{t.properties}</h2>
          <button
            className="studio-icon"
            type="button"
            aria-label={t.close}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>
        <p>{t.inspectorEmpty}</p>
      </div>
    );
  const Editor = contribution.Editor,
    Icon = contribution.icon;
  return (
    <>
      <div className="studio-panel-heading">
        <div>
          <p className="studio-overline">
            {creation ? t.newBlock : t.properties}
          </p>
          <h2>
            <Icon size={18} />
            {contribution.title(locale)}
          </h2>
        </div>
        <button
          type="button"
          className="studio-icon"
          aria-label={t.close}
          onClick={onCancel}
        >
          <X size={18} />
        </button>
      </div>
      <form
        className="studio-properties"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            onApply({
              id: creation?.id ?? block!.id,
              type,
              version: block?.version ?? 1,
              config,
            })
          ) {
            setDirty(false);
            onDirty(null);
          }
        }}
      >
        <fieldset className="studio-editor-fields" disabled={importingImage}>
          <Editor
            config={config}
            onChange={(value) => {
              setConfig(value);
              setDirty(true);
              onDirty(value);
            }}
            source={source}
            locale={locale}
            uploadImage={uploadImage}
            onImagePending={setImagePending}
          />
        </fieldset>
        <div className="studio-form-actions">
          <button
            className="studio-primary"
            type="submit"
            disabled={imagePending || importingImage || (!creation && !dirty)}
          >
            {creation ? t.create : t.apply}
          </button>
          {dirty && <span className="studio-hint">{t.changesHeld}</span>}
        </div>
      </form>
      {block && !creation && (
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
      {block && !creation && (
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
