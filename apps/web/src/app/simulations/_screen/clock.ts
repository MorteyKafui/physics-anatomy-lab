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
  /** The furthest it has come since it was let go: the graph's line is drawn as far as this. */
  reached = 0;
  /** All the time that has passed, whatever was let go or held again: a stopwatch counts by it. */
  passed = 0;
  private readonly heard = new Set<() => void>();

  /** Calls `hear` now, then at every moment and change after it, until the return is called. */
  hear(hear: () => void) {
    this.heard.add(hear);
    hear();
    return () => void this.heard.delete(hear);
  }
  private tell() {
    this.reached = Math.max(this.reached, this.time);
    for (const hear of this.heard) hear();
  }

  /** Whether it has come to its end. */
  get over() {
    return this.mode !== "held" && this.time >= this.end;
  }

  /**
   * Which page of a graph so many seconds across it is on, from 0. Where it stops by itself is the
   * right-hand edge of the page it was on, not the start of an empty one.
   */
  page(across: number) {
    const pages = this.time / across;
    return this.over ? Math.max(0, Math.ceil(pages - 1e-9) - 1) : Math.floor(pages + 1e-9);
  }

  /** Let go: from the start if it was held or is over, or on from where it was paused. */
  go() {
    if (this.mode === "running") return;
    if (this.mode === "held" || this.over) this.time = this.reached = 0;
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
    this.time = this.reached = 0;
    this.tell();
  }
  /**
   * Move on by `seconds` of the apparatus's time, or back if it is less than nothing; from held, that
   * lets it go and stops it there.
   */
  step(seconds: number) {
    const was = this.time;
    this.mode = "paused";
    this.time = Math.min(this.end, Math.max(0, was + seconds));
    this.passed += Math.max(0, this.time - was);
    this.tell();
  }
  /** Go to a moment and stop there, to look at it. No time passes. */
  seek(time: number) {
    this.mode = "paused";
    this.time = Math.min(this.end, Math.max(0, time));
    this.tell();
  }
  /** One frame of running. */
  advance(seconds: number) {
    if (this.mode !== "running") return;
    const was = this.time;
    this.time = Math.min(this.end, was + seconds);
    this.passed += this.time - was;
    if (this.over) this.mode = "paused";
    this.tell();
  }
}
