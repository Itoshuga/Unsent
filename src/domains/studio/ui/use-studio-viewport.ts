"use client";
import { useSyncExternalStore, type CSSProperties } from "react";
const subscribe = (change: () => void) => {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", change);
  viewport?.addEventListener("scroll", change);
  window.addEventListener("resize", change);
  return () => {
    viewport?.removeEventListener("resize", change);
    viewport?.removeEventListener("scroll", change);
    window.removeEventListener("resize", change);
  };
};
const snapshot = () => {
  const v = window.visualViewport;
  return [
    window.innerWidth,
    window.innerHeight,
    v?.width ?? window.innerWidth,
    v?.height ?? window.innerHeight,
    v?.offsetTop ?? 0,
  ].join(":");
};
const serverSnapshot = () => "0:0:0:0:0";
export function useStudioViewport() {
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot),
    [width = 0, layoutHeight = 0, visibleWidth = 0, height = 0, top = 0] = state
      .split(":")
      .map(Number);
  // A keyboard shortens the visual viewport without narrowing it like pinch zoom.
  const keyboard =
    width > 0 &&
    width < 1200 &&
    visibleWidth >= width * 0.9 &&
    height < layoutHeight * 0.75;
  const style: CSSProperties & { "--studio-visual-height"?: string } = keyboard
    ? {
        position: "fixed",
        left: 0,
        top,
        height,
        "--studio-visual-height": `${height}px`,
      }
    : {};
  return { keyboard, style };
}
