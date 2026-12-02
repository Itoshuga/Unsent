"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { LocalRun } from "../ports/run-repository";
import { PlayerSession } from "../application/session";
import { PlayerClock } from "../application/clock";
import { playerRepository } from "@/infrastructure/indexed-db/player-repository";
export function usePlayer(run: LocalRun) {
  const [session] = useState(
      () => new PlayerSession(run, playerRepository, () => crypto.randomUUID()),
    ),
    view = useSyncExternalStore(
      session.subscribe,
      session.getSnapshot,
      session.getSnapshot,
    ),
    [speed, setSpeed] = useState(1),
    [visible, setVisible] = useState(true),
    [closed, setClosed] = useState(false);
  const [clock] = useState(
    () =>
      new PlayerClock(
        run.observedClock,
        run.state.mode,
        () => performance.now(),
        () => Date.now(),
      ),
  );
  const presentationAt = useRef(0);
  useEffect(() => {
    const visibility = () => {
      const v = document.visibilityState === "visible";
      setVisible(v);
      clock.configure(
        v && session.getSnapshot().run.state.status !== "paused",
        speed,
      );
      if (!v) void session.checkpoint(clock.read());
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const c = new BroadcastChannel("unsent-session");
    c.onmessage = (e) => {
      if (e.data?.type === "sign-out" && e.data.ownerId === run.ownerId) {
        session.close();
        setClosed(true);
      }
    };
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      c.close();
    };
  }, [run.ownerId, session, speed, clock]);
  useEffect(() => {
    clock.configure(visible && view.run.state.status !== "paused", speed);
  }, [visible, view.run.state.status, speed, clock]);
  useEffect(() => {
    if (!visible || view.error || closed) return;
    const interval = setInterval(() => {
      const current = session.getSnapshot();
      if (current.busy || current.error) return;
      const now = clock.read(),
        state = current.run.state;
      if (
        state.status === "running" &&
        performance.now() >= presentationAt.current
      ) {
        presentationAt.current =
          performance.now() +
          { slow: 1600, standard: 850, fast: 300 }[
            run.source.story.settings.defaultPacing
          ] /
            (state.mode === "simulation" ? speed : 1);
        void session.command({ type: "advance", maxSteps: 100 }, now);
      } else if (
        state.status === "waiting" &&
        state.wait?.instruction.kind === "delay" &&
        state.wait.dueAt !== null
      ) {
        const due =
          state.wait.instruction.mode === "active"
            ? now.activeTimeMs
            : now.wallTimeMs;
        if (due >= state.wait.dueAt)
          void session.command({ type: "wake", waitId: state.wait.id }, now);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [
    clock,
    visible,
    view.error,
    closed,
    session,
    speed,
    run.source.story.settings.defaultPacing,
  ]);
  useEffect(() => {
    if (!visible || closed) return;
    const timer = setInterval(() => {
      const v = session.getSnapshot();
      if (
        !v.busy &&
        !v.error &&
        ["running", "waiting"].includes(v.run.state.status)
      )
        void session.checkpoint(clock.read());
    }, 2000);
    return () => clearInterval(timer);
  }, [session, visible, closed, clock]);
  const command = (action: Parameters<PlayerSession["command"]>[0]) =>
    session.command(action, clock.read());
  return { session, view, speed, setSpeed, command, closed };
}
