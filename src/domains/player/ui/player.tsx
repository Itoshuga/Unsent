"use client";
import { progressionCopy } from "@/domains/progression/ui/copy";
import { SyncControls } from "@/domains/progression/ui/sync-controls";
import { useEffect, useRef, useState } from "react";
import { House, ChevronLeft, Pause, Play, RotateCcw } from "lucide-react";
import type { LocalRun } from "../ports/run-repository";
import type { Locale } from "@/i18n/locales";
import { usePlayer } from "./use-player";
import { otherUnreadThread } from "../model/phone";
import { playerCopy } from "./copy";
import { appName } from "./apps";
import { PhoneScreens } from "./phone-screens";
import { Conversation } from "./messages";
import { Debugger } from "./debugger";
export function Player({
  initial,
  locale,
  onRestart,
}: {
  initial: LocalRun;
  locale: Locale;
  onRestart: (run: LocalRun) => void;
}) {
  const { session, view, speed, setSpeed, command, closed } =
      usePlayer(initial),
    { run, busy, error } = view,
    { state, phone, source } = run,
    t = playerCopy(locale),
    audio = useRef<AudioContext | null>(null),
    [audioError, setAudioError] = useState(false),
    [audioReady, setAudioReady] = useState(false);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (
      !phone.sound ||
      !audio.current ||
      !view.events.some(
        (e) =>
          e.payload.type === "message.added" &&
          e.payload.senderId !== source.story.settings.playerCharacterId,
      )
    )
      return;
    try {
      const a = audio.current,
        o = a.createOscillator(),
        gain = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(660, a.currentTime);
      o.frequency.exponentialRampToValueAtTime(440, a.currentTime + 0.12);
      gain.gain.setValueAtTime(0.035, a.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.16);
      o.connect(gain);
      gain.connect(a.destination);
      o.start();
      o.stop(a.currentTime + 0.17);
    } catch {
      /* Audio remains optional; the setting action reports availability. */
    }
  }, [view.events, phone.sound, source.story.settings.playerCharacterId]);
  async function sound(on: boolean) {
    if (on) {
      try {
        audio.current ??= new AudioContext();
        await audio.current.resume();
        setAudioError(false);
        setAudioReady(true);
      } catch {
        setAudioError(true);
        return;
      }
    }
    await session.phone({ ...phone, sound: on });
  }
  if (closed) return <p role="alert">{t.closed}</p>;
  const conversation =
      phone.screen === "messages" && phone.conversationId
        ? session.visibleConversations.find(
            (c) => c.id === phone.conversationId,
          )
        : null,
    unreadThread =
      conversation &&
      source.story.settings.enabledApps.includes("notifications")
        ? otherUnreadThread(
            state,
            phone,
            source.story.settings.playerCharacterId,
          )
        : null,
    enabled =
      phone.screen === "home" ||
      source.story.settings.enabledApps.includes(phone.screen),
    choiceConversation =
      state.wait?.instruction.kind === "choice"
        ? state.wait.instruction.conversationId
        : null;
  return (
    <div
      className={`player-experience ${state.mode === "simulation" ? "is-simulation" : ""}`}
    >
      <div className="player-session-controls">
        <span className="player-eyebrow">
          {run.published
            ? progressionCopy(locale).published
            : state.mode === "simulation"
              ? t.simulation
              : t.preview}
        </span>
        <div>
          <button
            title={state.status === "paused" ? t.continue : t.pause}
            aria-label={state.status === "paused" ? t.continue : t.pause}
            disabled={
              busy ||
              !!error ||
              !["running", "waiting", "paused"].includes(state.status)
            }
            onClick={() =>
              void command({
                type: state.status === "paused" ? "resume" : "pause",
              })
            }
          >
            {state.status === "paused" ? (
              <Play size={18} />
            ) : (
              <Pause size={18} />
            )}
          </button>
          <button
            aria-label={t.restart}
            title={t.restart}
            onClick={() => onRestart(run)}
          >
            <RotateCcw size={18} />
          </button>
          {state.mode === "simulation" && (
            <button
              aria-label={t.step}
              title={t.step}
              disabled={
                busy ||
                !!error ||
                state.status !== "paused" ||
                state.paused?.status !== "running"
              }
              onClick={() =>
                void (async () => {
                  if (!(await command({ type: "resume" }))) return;
                  await command({ type: "advance", maxSteps: 1 });
                  if (
                    ["running", "waiting"].includes(
                      session.getSnapshot().run.state.status,
                    )
                  )
                    await command({ type: "pause" });
                })()
              }
            >
              <Play size={14} />
            </button>
          )}
          {state.mode === "simulation" && (
            <label>
              {t.speed}
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                <option value={1}>1×</option>
                <option value={10}>10×</option>
                <option value={100}>100×</option>
              </select>
            </label>
          )}
        </div>
      </div>
      {phone.sound && !audioReady && (
        <button className="player-primary" onClick={() => void sound(true)}>
          {t.enableSound}
        </button>
      )}
      {error && (
        <div role="alert" className="player-error">
          <p>
            {error === "conflict"
              ? t.conflict
              : error === "storage"
                ? t.storage
                : t.executionError}
          </p>
          {error === "storage" ? (
            <button onClick={() => void session.retry()}>{t.retry}</button>
          ) : (
            <button onClick={() => window.location.reload()}>{t.reload}</button>
          )}
        </div>
      )}
      <div
        className="phone-shell"
        data-text-size={phone.textSize}
        data-reduce-motion={phone.reduceMotion}
      >
        <div className="phone-status">
          <span>unsent</span>
          <span>{t.fiction}</span>
        </div>
        <header className="phone-header">
          <button
            aria-label={phone.conversationId ? t.back : t.home}
            disabled={busy || !!error}
            onClick={() =>
              void session.phone({
                ...phone,
                screen: phone.conversationId ? "messages" : "home",
                conversationId: null,
              })
            }
          >
            {phone.conversationId ? (
              <ChevronLeft size={22} />
            ) : (
              <House size={20} />
            )}
          </button>
          <h2>{conversation?.title ?? appName(phone.screen, locale)}</h2>
          <span className="phone-pause-indicator">
            {state.status === "paused" ? (
              <Pause size={14} aria-label={t.paused} />
            ) : null}
          </span>
        </header>
        <div className="phone-screen" inert={busy || !!error}>
          {!enabled ? (
            <p>{t.notAvailable}</p>
          ) : conversation ? (
            <Conversation
              key={conversation.id}
              state={state}
              phone={phone}
              source={source}
              session={session}
              locale={locale}
              disabled={busy || !!error}
              onChoose={(waitId, optionId) =>
                void command({ type: "choose", waitId, optionId })
              }
            />
          ) : (
            <PhoneScreens
              run={run}
              session={session}
              locale={locale}
              onSound={(on) => void sound(on)}
            />
          )}
        </div>
        {unreadThread &&
          (!choiceConversation ||
            choiceConversation === phone.conversationId) && (
            <button
              type="button"
              className="phone-thread-notice"
              disabled={busy || !!error}
              onClick={() => void session.openConversation(unreadThread)}
            >
              {t.unreadMessage} ·{" "}
              {
                source.story.conversations.find((c) => c.id === unreadThread)
                  ?.title
              }
            </button>
          )}
        {choiceConversation && phone.conversationId !== choiceConversation && (
          <button
            className="phone-choice-notice"
            disabled={busy || !!error}
            onClick={() => void session.openConversation(choiceConversation)}
          >
            {t.choose} ·{" "}
            {
              source.story.conversations.find(
                (c) => c.id === choiceConversation,
              )?.title
            }
          </button>
        )}
        {["completed", "awaiting-content", "error", "paused"].includes(
          state.status,
        ) && (
          <div className="phone-state" role="status">
            {state.status === "completed"
              ? t.complete
              : state.status === "awaiting-content"
                ? t.awaiting
                : state.status === "error"
                  ? t.executionError
                  : t.paused}
            {state.error && <code>{state.error.code}</code>}
          </div>
        )}
        {run.published ? (
          <div className="phone-cloud-save">
            <SyncControls run={run} locale={locale} />
          </div>
        ) : (
          <footer className="phone-save" role="status" aria-label={t.local}>
            {busy ? t.saving : t.local}
          </footer>
        )}
      </div>
      {audioError && <p role="status">{t.soundBlocked}</p>}
      <p className="player-announcement" aria-live="polite">
        {view.events
          .flatMap((e) => {
            const p = e.payload;
            if (
              p.type !== "message.added" ||
              p.conversationId !== phone.conversationId ||
              p.senderId === source.story.settings.playerCharacterId
            )
              return [];
            return [
              `${source.characters.find((c) => c.id === p.senderId)?.displayName ?? ""}: ${p.text}`,
            ];
          })
          .join(" ")}
      </p>
      {state.mode === "simulation" && (
        <Debugger
          state={state}
          source={source}
          locale={locale}
          command={command}
          disabled={busy || !!error}
        />
      )}
    </div>
  );
}
