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

/**
 * From crest to crest straight ahead of the siren, for v > 0, or straight behind, for v < 0, m. At the
 * speed of sound or above there is nothing ahead of it; behind it, it may go as fast as it likes.
 */
export function crestsApart(pitch: number, v: number, c: number): number {
  if (!(c > 0) || !(v < c)) slower(v, c);
  return (c - v) / pitch;
}

/**
 * A siren faster than sound, going past a listener who stands still. It outruns its own waves, so they
 * pile up on a cone behind it, whose half-angle is asin(c/v): in one second the waves spread c while
 * the siren goes v. Until the cone reaches the listener there is nothing to hear. It arrives when the
 * siren is already D √((v/c)² − 1) past, and every wave on it arrives at once: the boom. The equation
 * for what is heard, above, now has two answers, so after the boom two sounds arrive together: what
 * was sent since the cone's own sound left, and what was sent before it, last first, so backwards.
 */
const faster = (v: number, c: number) => {
  if (!(c > 0)) throw new RangeError(`the speed of sound must be positive, got ${c}`);
  if (!(v > c)) throw new RangeError(`a siren at ${v} m/s is not faster than sound`);
};

/** Between the cone's edge and the siren's way, radians. */
export function coneAngle(v: number, c: number): number {
  faster(v, c);
  return Math.asin(c / v);
}

export interface Boom {
  /** When the cone reaches the listener, s, and how far past the siren is by then, m. */
  readonly time: number;
  readonly past: number;
  /** How long the boom's own sound was on its way, s, and where the siren was as it left, m. */
  readonly ago: number;
  readonly from: number;
}
export function boomAt(siren: Siren, listener: Listener, c: number): Boom {
  const { speed: v, start } = siren;
  faster(v, c);
  const steep = Math.sqrt((v / c) ** 2 - 1);
  const past = listener.aside * steep;
  const from = listener.along - listener.aside / steep;
  const time = (listener.along + past - start) / v;
  return { time, past, from, ago: (listener.along + past - from) / v };
}

/**
 * What reaches the listener t seconds in from a siren faster than sound: nothing before the boom, and
 * then two sounds, the one sent later first. The other is heard backwards.
 */
export function heardBehindCone(
  siren: Siren,
  listener: Listener,
  c: number,
  t: number,
): readonly [Heard, Heard] | null {
  const { speed: v, pitch, start } = siren;
  faster(v, c);
  const past = start + v * t - listener.along;
  const under = (c * past) ** 2 - (v * v - c * c) * listener.aside ** 2;
  if (past <= 0 || under < 0) return null;
  const sent = (sign: 1 | -1): Heard => {
    const ago = (past * v + sign * Math.sqrt(under)) / (v * v - c * c);
    const from = start + v * (t - ago);
    const distance = c * ago;
    const cos = (listener.along - from) / distance;
    return { pitch: (pitch * c) / Math.abs(c - v * cos), ago, distance, from };
  };
  return [sent(-1), sent(1)];
}

/** The two pitches once it is far away, Hz: sent since it passed, and backwards. */
export function pitchesLeftBehind(pitch: number, v: number, c: number): readonly [number, number] {
  faster(v, c);
  return [(pitch * c) / (v + c), (pitch * c) / (v - c)];
}
