/**
 * A siren that moves past a listener in still air, slower than sound. SI units.
 *
 * Each crest leaves the siren and spreads at the speed of sound, c, from where the siren was, not
 * from where it is now. What is heard at a time t left the siren u seconds earlier, when it was
 * c u away. With the siren now X past the listener along its way, and the listener D to the side,
 *
 *   (c u)² = (X − v u)² + D²
 *
 * which has one answer for v < c. The siren has moved on by v cos θ for each second of sound sent
 * toward the listener, so the crests arrive closer together, or further apart, and the pitch is
 *
 *   f′ = f / (1 − (v / c) cos θ)
 *
 * with θ between its way and the line to the listener, as the sound left: f / (1 − v/c) straight
 * ahead and f / (1 + v/c) straight behind. Cross-checked against validation/pa_validation/doppler.py,
 * which knows no formula for the pitch: it sends out crests and times them as they arrive.
 */
export interface Siren {
  /** Its own pitch, Hz, and its speed, m/s to the right. */
  readonly pitch: number;
  readonly speed: number;
  /** Where it is at t = 0, m along the track. */
  readonly start: number;
}
export interface Listener {
  /** Along the track, and to its side, m. */
  readonly along: number;
  readonly aside: number;
}
export interface Heard {
  /** Hz. */
  readonly pitch: number;
  /** How long ago it left the siren, s; how far it has come, m; and where the siren was then, m. */
  readonly ago: number;
  readonly distance: number;
  readonly from: number;
}

const slower = (v: number, c: number) => {
  if (!(c > 0)) throw new RangeError(`the speed of sound must be positive, got ${c}`);
  if (!(Math.abs(v) < c)) throw new RangeError(`a siren at ${v} m/s is not slower than sound`);
};

/** What reaches the listener t seconds in, from a siren that was moving all along. */
export function heardAt(siren: Siren, listener: Listener, c: number, t: number): Heard {
  const { speed: v, pitch } = siren;
  slower(v, c);
  const past = siren.start + v * t - listener.along;
  const a = c * c - v * v;
  const ago = (Math.sqrt((past * v) ** 2 + a * (past * past + listener.aside ** 2)) - past * v) / a;
  const distance = c * ago;
  const from = siren.start + v * (t - ago);
  const cos = distance > 0 ? (listener.along - from) / distance : 0;
  return { pitch: pitch / (1 - (v / c) * cos), ago, distance, from };
}

/** The pitch straight ahead of the siren, for v > 0, or straight behind it, for v < 0, Hz. */
export function pitchAhead(pitch: number, v: number, c: number): number {
  slower(v, c);
  return pitch / (1 - v / c);
}
/** The rule for low speeds: the pitch rises by the share v is of the speed of sound. */
export const pitchAheadIfSlow = (pitch: number, v: number, c: number) => pitch * (1 + v / c);

/** From crest to crest straight ahead of the siren, for v > 0, or straight behind, for v < 0, m. */
export function crestsApart(pitch: number, v: number, c: number): number {
  slower(v, c);
  return (c - v) / pitch;
}
