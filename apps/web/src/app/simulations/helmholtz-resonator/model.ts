/**
 * The singing flask's numbers, all from the Helmholtz model in @pa/physics (AGENTS.md rule 1):
 * the set-up the visitor makes, and what it gives. Kept apart from React so it is tested on its
 * own.
 */
import { HELMHOLTZ_SETUP } from "@pa/apparatus/helmholtz";
import { helmholtz } from "@pa/physics";

export interface FlaskState {
  /** Water poured into the flask, cm³. */
  readonly water: number;
  /** The signal generator's frequency, Hz. */
  readonly frequency: number;
  /** The room's temperature, °C. */
  readonly temperature: number;
  /** The water in it is being worked out (ADR 0071). */
  readonly covered?: boolean;
}

export const FLASK = HELMHOLTZ_SETUP.flask;

export const WATER = {
  min: 0,
  max: HELMHOLTZ_SETUP.waterMax,
  step: 5,
  decimals: 0,
  fine: 5,
  coarse: 50,
} as const;
export const FREQUENCY = {
  min: HELMHOLTZ_SETUP.range[0],
  max: HELMHOLTZ_SETUP.range[1],
  step: 0.5,
  decimals: 1,
  fine: 1,
  coarse: 10,
} as const;
/** A laboratory from a cold morning to a hot afternoon. */
export const TEMPERATURE = { min: 10, max: 40, step: 1, decimals: 0, fine: 1, coarse: 5 } as const;

export const stateOf = (s: FlaskState) => ({
  waterVolume: s.water * 1e-6,
  temperatureC: s.temperature,
});

/** The flask's own note, Hz. */
export const f0Of = (s: FlaskState) => helmholtz.resonantFrequency(FLASK, stateOf(s)) ?? Number.NaN;

/** The generator's dial is set to a half hertz. */
export const onDial = (hz: number) =>
  Math.min(FREQUENCY.max, Math.max(FREQUENCY.min, Math.round(hz * 2) / 2));

/** The figure opens a little below the flask's note, as its tour does: not yet singing. */
export const INITIAL: FlaskState = (() => {
  const start = { water: HELMHOLTZ_SETUP.water, frequency: 0, temperature: HELMHOLTZ_SETUP.room };
  return { ...start, frequency: onDial(f0Of(start) * 0.92) };
})();

/** Loudness, as a share of the loudest, at or above which the flask is said to sing: −0.5 dB. */
export const SINGING = 10 ** (-0.5 / 20);

export interface FlaskReadings {
  readonly speed: number;
  /** Air left in the bulb, m³. */
  readonly air: number;
  readonly area: number;
  readonly neck: number;
  readonly f0: number;
  /** 1/f₀², s². */
  readonly inverse: number;
  /** Loudness at the mouth, 0 to 1. */
  readonly loudness: number;
  readonly db: number;
  /** 1 above the note, −1 below, 0 singing. */
  readonly side: -1 | 0 | 1;
}

/** Every reading for a set-up, from the model. */
export function readingsOf(s: FlaskState): FlaskReadings {
  const st = stateOf(s);
  const f0 = f0Of(s);
  const loud = helmholtz.loudness(FLASK, st, s.frequency) ?? 0;
  return {
    speed: helmholtz.speedOfSound(s.temperature) ?? Number.NaN,
    air: helmholtz.airVolume(FLASK, st.waterVolume) ?? Number.NaN,
    area: helmholtz.neckArea(FLASK) ?? Number.NaN,
    neck: helmholtz.effectiveNeckLength(FLASK) ?? Number.NaN,
    f0,
    inverse: helmholtz.inverseFrequencySquared(FLASK, st) ?? Number.NaN,
    loudness: loud,
    db: 20 * Math.log10(Math.max(loud, 1e-9)),
    side: loud >= SINGING ? 0 : s.frequency > f0 ? 1 : -1,
  };
}

/** f₀ against the air left in the bulb, cm³ against Hz, over the water the flask can take. */
export function noteCurve(s: FlaskState): [number, number][] {
  const out: [number, number][] = [];
  for (let w = WATER.max; w >= WATER.min; w -= 5) {
    const r = readingsOf({ ...s, water: w });
    out.push([r.air * 1e6, r.f0]);
  }
  return out;
}

/** How loudly the flask answers each note the generator can play, Hz against 0–1. */
export function loudnessCurve(s: FlaskState): [number, number][] {
  const out: [number, number][] = [];
  for (let f = FREQUENCY.min; f <= FREQUENCY.max; f += 1)
    out.push([f, readingsOf({ ...s, frequency: f }).loudness]);
  // Its peak, drawn at its top wherever it falls between two whole hertz.
  const f0 = f0Of(s);
  if (f0 > FREQUENCY.min && f0 < FREQUENCY.max)
    out.push([f0, readingsOf({ ...s, frequency: f0 }).loudness]);
  return out.sort((a, b) => a[0] - b[0]);
}
