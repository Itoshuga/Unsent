import { useState } from "react";
import {
  ArrowDownRight,
  Cable,
  Flag,
  MousePointer2,
  Plus,
  SlidersHorizontal,
  Unplug,
  X,
} from "lucide-react";
import type { DraftBlock } from "@/domains/stories/model/schema";
import type { StudioScene, SceneDocument } from "../model/schema";
import { ports, type StudioCommand } from "../model/commands";
import type { Locale } from "@/i18n/locales";
import { say, studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel, portLabel } from "./labels";
import { Field } from "./blocks/shared";
import { BlockSelect } from "./block-select";
import { BlockFields, type BlockEditing } from "./block-fields";

interface InspectorProps {
  header?: boolean;
  fieldsKey?: string;
  block: DraftBlock | undefined;
  source: StudioScene;
  document: SceneDocument;
  locale: Locale;
  editing: BlockEditing;
  onCancel: () => void;
  onSelectBlock?: (id: string) => void;
  onCommand: (command: StudioCommand) => void;
  onInsert: (blockId: string, portId: string) => void;
}

export function Inspector({
  block,
  source,
  document,
  locale,
  editing,
  onCancel,
  onCommand,
  onInsert,
  onSelectBlock,
  fieldsKey,
  header = true,
}: InspectorProps) {
  const t = studioCopy(locale);
  const [section, setSection] = useState<"fields" | "connections">("fields");
  const contribution = block && blockContribution(block.type);
  const title = contribution?.title(locale) ?? t.properties;
  const Icon = contribution?.icon ?? MousePointer2;
  const destinations = document.graph.blocks.map((b, index) => ({
    id: b.id,
    label: `${index + 1}. ${blockLabel(b, source, locale)}`,
  }));
  const outputs = block ? ports(block) : [];
  const isEntry = block && document.graph.entryBlockId === block.id;

  return (
    <div className={`studio-inspector tone-${contribution?.tone ?? "sage"}`}>
      <div className="inspector-head">
        <span className="inspector-type-icon">
          <Icon size={20} aria-hidden="true" />
        </span>
        <h2>{title}</h2>
        {header && (
          <button
            className="studio-icon inspector-close"
            type="button"
            aria-label={t.close}
            onClick={onCancel}
          >
            <X size={17} />
          </button>
        )}
      </div>
      {onSelectBlock && destinations.length > 0 && (
        <div className="inspector-picker">
          <BlockSelect
            label={say(locale, "Bloc à modifier", "Block to edit")}
            locale={locale}
            value={block?.id ?? ""}
            options={destinations}
            onChange={(id) => {
              if (id) onSelectBlock(id);
            }}
          />
        </div>
      )}
      {!block ? (
        <p className="inspector-placeholder">
          {destinations.length
            ? t.inspectorEmpty
            : say(
                locale,
                "Ajoutez un bloc pour commencer à écrire cette scène.",
                "Add a block to start writing this scene.",
              )}
        </p>
      ) : (
        <>
          <div
            className="inspector-sections"
            role="group"
            aria-label={say(
              locale,
              "Afficher dans le panneau",
              "Show in panel",
            )}
          >
            <button
              type="button"
              aria-pressed={section === "fields"}
              onClick={() => setSection("fields")}
            >
              <SlidersHorizontal size={15} />
              {t.properties}
            </button>
            <button
              type="button"
              aria-pressed={section === "connections"}
              onClick={() => setSection("connections")}
            >
              <Cable size={15} />
              {t.connections}
            </button>
          </div>
          <div className="inspector-body" hidden={section !== "fields"}>
            <BlockFields
              key={fieldsKey ?? block.id}
              block={block}
              source={source}
              locale={locale}
              editing={editing}
            />
            <details className="studio-block-identity">
              <summary>
                {say(locale, "Identifiant du bloc", "Block identifier")}
              </summary>
              <Field label={`${t.block} ID`}>
                <input
                  readOnly
                  value={block.id}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </Field>
            </details>
          </div>
          {section === "connections" && (
            <section
              className="studio-connections inspector-routing"
              aria-label={t.connections}
            >
              {isEntry ? (
                <p className="inspector-entry">
                  <Flag size={14} />
                  {say(
                    locale,
                    "Point de départ de la scène",
                    "Scene starts here",
                  )}
                </p>
              ) : (
                <button
                  type="button"
                  className="studio-text-button"
                  onClick={() =>
                    onCommand({ type: "entry", blockId: block.id })
                  }
                >
                  <Flag size={14} />
                  {t.entry}
                </button>
              )}
              {outputs.length === 0 && (
                <p className="studio-hint">
                  {say(
                    locale,
                    "Ce bloc termine ce chemin et ne possède pas de sortie.",
                    "This block ends this path and has no output.",
                  )}
                </p>
              )}
              {outputs.map((port) => {
                const edge = document.graph.edges.find(
                  (e) => e.fromBlockId === block.id && e.fromPortId === port.id,
                );
                const next =
                  edge &&
                  destinations.find((option) => option.id === edge.toBlockId);
                const label = portLabel(block, port.id, locale);
                return (
                  <div
                    className="studio-port-editor inspector-route"
                    key={port.id}
                  >
                    <h3>
                      <ArrowDownRight size={16} />
                      {label}
                    </h3>
                    {edge && next ? (
                      <div className="studio-connected">
                        <span title={next.label}>{next.label}</span>
                        <button
                          type="button"
                          className="studio-icon"
                          aria-label={`${t.disconnect} · ${label}`}
                          title={t.disconnect}
                          onClick={() =>
                            onCommand({ type: "disconnect", edgeId: edge.id })
                          }
                        >
                          <Unplug size={16} />
                        </button>
                      </div>
                    ) : (
                      <BlockSelect
                        label={`${t.target} · ${label}`}
                        value=""
                        options={destinations}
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
                      type="button"
                      onClick={() => onInsert(block.id, port.id)}
                    >
                      <Plus size={15} />
                      {t.insertAfter}
                    </button>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
