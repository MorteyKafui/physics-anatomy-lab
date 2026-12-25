/**
 * The magnet in the visitor's hand. Its speed is the hand's, so the meter kicks as it is dragged and
 * falls back when it is held still, as on a real bench. Kept out of React, like the run's clock: the
 * bench and the inside view hear each moment of it.
 */
/** The hand's speed is smoothed over about this long, s: a pointer moves in small jumps. */
const SMOOTH = 0.05;

export class Hand {
  /** Where the magnet was left, mm; null while it has not been touched. */
  place: number | null = null;
  /** m/s. */
  speed = 0;
  /** The highest the meter has shown since it was taken hold of. */
  top = 0;
  private want = 0;
  private from = 0;
  private last = 0;
  private frame = 0;
  private readonly heard = new Set<() => void>();

  hear(draw: () => void) {
    this.heard.add(draw);
    return () => {
      this.heard.delete(draw);
      if (this.heard.size === 0) this.stop();
    };
  }
  private tell() {
    for (const draw of this.heard) draw();
  }
  private stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
  /** Taken hold of, or moved, to a place. */
  drag(place: number) {
    if (this.place === null || !this.frame) this.from = this.place ?? place;
    this.place ??= place;
    this.want = place;
    if (this.frame) return;
    this.last = 0;
    this.top = 0;
    this.frame = requestAnimationFrame((now) => this.tick(now));
  }
  /** One moment of it, `seconds` after the last. */
  move(seconds: number) {
    this.place = this.want;
    const now = (this.want - this.from) / 1000 / seconds;
    this.speed += (now - this.speed) * (1 - Math.exp(-seconds / SMOOTH));
    this.from = this.want;
    if (Math.abs(this.speed) < 1e-3) this.speed = 0;
  }
  private tick(now: number) {
    if (this.last) this.move(Math.max(1e-3, Math.min(0.1, (now - this.last) / 1000)));
    this.last = now;
    this.tell();
    // Held still, there is nothing more to draw.
    this.frame =
      this.speed === 0 && this.from === this.want && this.last && this.rested()
        ? 0
        : requestAnimationFrame((next) => this.tick(next));
  }
  private still = 0;
  private rested() {
    this.still = this.speed === 0 ? this.still + 1 : 0;
    if (this.still < 3) return false;
    this.still = 0;
    return true;
  }
  /** Back where the winder has it. */
  clear() {
    this.stop();
    this.place = null;
    this.speed = this.top = 0;
  }
}
