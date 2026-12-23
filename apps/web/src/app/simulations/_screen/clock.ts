/**
 * The clock of a run: something let go, moving, and stopped again. It is kept out of React, because
 * it changes sixty times a second: the apparatus and the graph hear each moment from it and draw
 * themselves, so both always show the same one.
 */
export type RunMode = "held" | "running" | "paused";

export class RunClock {
  /** Seconds of the apparatus's time since it was let go. */
  time = 0;
  mode: RunMode = "held";
  /** When it stops by itself, as a ball does when it lands. */
  end = Infinity;
  private readonly heard = new Set<() => void>();

  /** Calls `hear` now, then at every moment and change after it, until the return is called. */
  hear(hear: () => void) {
    this.heard.add(hear);
    hear();
    return () => void this.heard.delete(hear);
  }
  private tell() {
    for (const hear of this.heard) hear();
  }

  /** Whether it has come to its end. */
  get over() {
    return this.mode !== "held" && this.time >= this.end;
  }

  /** Let go: from the start if it was held or is over, or on from where it was paused. */
  go() {
    if (this.mode === "running") return;
    if (this.mode === "held" || this.over) this.time = 0;
    this.mode = "running";
    this.tell();
  }
  pause() {
    if (this.mode !== "running") return;
    this.mode = "paused";
    this.tell();
  }
  /** Take hold of it again, back where it starts. */
  hold() {
    this.mode = "held";
    this.time = 0;
    this.tell();
  }
  /** Move on by `seconds` of the apparatus's time; from held, that lets it go and stops it there. */
  step(seconds: number) {
    if (this.mode === "held") this.time = 0;
    this.mode = "paused";
    this.time = Math.min(this.end, this.time + seconds);
    this.tell();
  }
  /** One frame of running. */
  advance(seconds: number) {
    if (this.mode !== "running") return;
    this.time = Math.min(this.end, this.time + seconds);
    if (this.over) this.mode = "paused";
    this.tell();
  }
}
