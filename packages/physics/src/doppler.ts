/**
 * The Doppler effect: a siren (the source) and a listener (the observer), either or both moving along
 * parallel lines in still air, each slower than sound. SI units.
 *
 * Each crest leaves the siren and spreads at the speed of sound, c, from where the siren was, not
 * from where it is now. What is heard at a time t left the siren u seconds earlier, when it was
 * c u away. With the siren now X past the listener along their way, and D to the side,
 *
 *   (c u)² = (X − v u)² + D²
 *
 * which has one answer for v < c. Two things then change the pitch, each for a reason of its own.
 * The siren moves on by v cos θ for each second of sound it sends toward the listener, so the crests
 * are closer together, or further apart. The listener, moving at w away along the way the sound
 * comes, meets them less often, or more often if it comes toward them:
 *
 *   f′ = f (c − w cos φ) / (c − v cos θ)
 *
 * On one line that is f (c ± vₒ) / (c ∓ vₛ), the upper signs for coming closer. Cross-checked against
 * validation/pa_validation/doppler.py, which knows no formula for the pitch: it sends out crests and
 * times them as they reach the listener.
 */
export interface Siren {
  /** Its own pitch, Hz, and its speed, m/s to the right. */
  readonly pitch: number;
  readonly speed: number;
  /** Where it is at t = 0, m along the track. */
  readonly start: number;
}
export interface Listener {
  /** Where it is at t = 0 along the track, and to its side, m. */
  readonly along: number;
  readonly aside: number;
  /** Its own speed, m/s to the right; it stands still if this is left out. */
  readonly speed?: number;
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

/** What reaches the listener t seconds in, when both have been moving all along. */
export function heardAt(siren: Siren, listener: Listener, c: number, t: number): Heard {
  const { speed: v, pitch } = siren;
  const { speed: w = 0 } = listener;
  slower(v, c);
  slower(w, c);
  const here = listener.along + w * t;
  const past = siren.start + v * t - here;
  const a = c * c - v * v;
  const ago = (Math.sqrt((past * v) ** 2 + a * (past * past + listener.aside ** 2)) - past * v) / a;
  const distance = c * ago;
  const from = siren.start + v * (t - ago);
  const cos = distance > 0 ? (here - from) / distance : 0;
  return { pitch: (pitch * (c - w * cos)) / (c - v * cos), ago, distance, from };
}

/**
 * The pitch heard on one line with the siren, Hz: each speed counts toward the other as positive,
 * and away from it as negative, m/s.
 */
export function dopplerPitch(pitch: number, source: number, observer: number, c: number): number {
  slower(source, c);
  slower(observer, c);
  return (pitch * (c + observer)) / (c - source);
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
