import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import {
  definitionReference,
  variableKey,
  valueMatches,
} from "@/core/story/variables";
import type { NarrativeState } from "@/core";
import type { PlayerSource } from "../model/source";
import type { PlayerSession } from "../application/session";
import { playerCopy } from "./copy";
export function Debugger({
  state,
  source,
  locale,
  command,
  disabled,
}: {
  state: NarrativeState;
  source: PlayerSource;
  locale: Locale;
  command: (
    action: Parameters<PlayerSession["command"]>[0],
  ) => Promise<boolean>;
  disabled: boolean;
}) {
  const t = playerCopy(locale),
    [error, setError] = useState("");
  return (
    <details className="player-debugger">
      <summary>{t.inspect}</summary>
      <p>
        {t.current}:{" "}
        <code>
          {state.cursor.chapterId}/{state.cursor.sceneId}/{state.cursor.blockId}
        </code>
      </p>
      {state.error && (
        <p role="alert">
          <code>{state.error.code}</code>
        </p>
      )}
      <h3>{t.variables}</h3>
      {!Object.keys(state.variables).length && <p>{t.noVariables}</p>}
      {source.story.variables
        .filter((v) => state.variables[variableKey(definitionReference(v))])
        .map((v) => {
          const key = variableKey(definitionReference(v)),
            value = state.variables[key]!;
          return (
            <form
              key={key + String(value.value)}
              onSubmit={(e) => {
                e.preventDefault();
                const raw = new FormData(e.currentTarget).get("value"),
                  val =
                    v.type === "boolean"
                      ? raw === "true"
                      : v.type === "integer" || v.type === "decimal"
                        ? Number(raw)
                        : String(raw);
                if (
                  !valueMatches(v, val) ||
                  JSON.stringify(val).length > 3000
                ) {
                  setError(t.invalid);
                  return;
                }
                void command({
                  type: "simulation.variable",
                  reference: definitionReference(v),
                  value: val,
                }).then((ok) => {
                  setError(ok ? "" : t.invalid);
                });
              }}
            >
              <label>
                {v.name}
                <small>{key}</small>
                {v.type === "boolean" || v.type === "enum" ? (
                  <select
                    name="value"
                    defaultValue={String(value.value)}
                    disabled={disabled || state.status !== "paused"}
                  >
                    {(v.type === "boolean"
                      ? ["true", "false"]
                      : (v.values ?? [])
                    ).map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    name="value"
                    type={
                      v.type === "integer" || v.type === "decimal"
                        ? "number"
                        : "text"
                    }
                    step={v.type === "integer" ? "1" : "any"}
                    maxLength={8000}
                    defaultValue={String(value.value)}
                    disabled={disabled || state.status !== "paused"}
                  />
                )}
              </label>
              <button disabled={disabled || state.status !== "paused"}>
                {t.apply}
              </button>
            </form>
          );
        })}
      {error && <p role="alert">{error}</p>}
      <h3>{t.trace}</h3>
      <ol>
        {Object.entries(state.visits)
          .slice(-100)
          .map(([address, visits]) => (
            <li key={address}>
              <code>{address}</code> ×{visits}
            </li>
          ))}
      </ol>
    </details>
  );
}
