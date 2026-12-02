import type { Clock } from "@/core";
/** Host-only clock. Simulation speed changes observations, never authored durations. */
export class PlayerClock {
  private active: number;
  private wall: number;
  private last: number;
  private speed = 1;
  private activeEnabled = false;
  constructor(
    clock: Clock,
    private mode: "play" | "simulation",
    private monotonic: () => number,
    private wallNow: () => number,
  ) {
    this.active = clock.activeTimeMs;
    this.wall = clock.wallTimeMs;
    this.last = monotonic();
  }
  read(): Clock {
    const now = this.monotonic(),
      delta = Math.max(0, now - this.last);
    this.last = now;
    if (this.activeEnabled) this.active += delta * this.speed;
    this.wall =
      this.mode === "play"
        ? Math.max(this.wall, this.wallNow())
        : this.wall + delta * this.speed;
    return {
      wallTimeMs: Math.floor(this.wall),
      activeTimeMs: Math.floor(this.active),
    };
  }
  configure(active: boolean, speed: number) {
    this.read();
    this.activeEnabled = active;
    this.speed =
      this.mode === "simulation" ? Math.min(100, Math.max(1, speed)) : 1;
  }
}
