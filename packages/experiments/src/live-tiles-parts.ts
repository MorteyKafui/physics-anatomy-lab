/**
 * Each practical's live tiles (live-tiles.ts). Kept apart by practical in this one file of small
 * objects, each using only its own practical's parser; a lab imports its own part by name.
 */
import { convergingLens } from "./converging-lens";
import { asLensReading } from "./converging-lens-bench";
import { asPinsReading, lensPins } from "./converging-lens-pins";
import { times, type LivePart } from "./live-tiles";
import { asMixturesReading, methodOfMixtures } from "./method-of-mixtures";
import { asSolidReading, hotSolid } from "./method-of-mixtures-solid";
import { ohmsLaw } from "./ohms-law";
import { asOhmsLawReading } from "./ohms-law-table";
import { asReading, READING_PLAN } from "./pendulum-table";
import { simplePendulum } from "./simple-pendulum";

const N = simplePendulum.swings;

export const PENDULUM_LIVE: LivePart<ReturnType<typeof asReading> & object> = {
  experiment: simplePendulum.id,
  parse: asReading,
  target: READING_PLAN.lengths.length,
  tiles: (r) => {
    const T = r.t / N;
    return [
      { id: "l", value: r.l * 100, unit: "cm", digits: 1 },
      { id: "t", value: r.t, unit: "s", digits: 2 },
      { id: "T", value: T, unit: "s", digits: 3 },
      { id: "T2", value: T * T, unit: "s²", digits: 3 },
    ];
  },
  // The student's own factors: equal in a careful run, which is the straight line's reason.
  note: (a, b) => ({
    key: "lab.live.why.simple-pendulum",
    params: { lf: times(a.l, b.l), t2f: times((a.t / N) ** 2, (b.t / N) ** 2) },
  }),
};

export const OHMS_LAW_LIVE: LivePart<ReturnType<typeof asOhmsLawReading> & object> = {
  experiment: ohmsLaw.id,
  parse: asOhmsLawReading,
  target: ohmsLaw.jockeyPositions.length,
  tiles: (r) => [
    { id: "PJ", value: r.pj * 100, unit: "cm", digits: 1 },
    { id: "I", value: r.current, unit: "A", digits: 2 },
    { id: "V", value: r.voltage, unit: "V", digits: 2 },
  ],
  note: () => ({ key: "lab.live.why.ohms-law" }),
};

/** 1/u + 1/v in cm⁻¹, as the sentence gives it: the same in a careful run, 1/f. */
const sum = (u: number, v: number) => (1 / u + 1 / v).toFixed(4);

export const LENS_LIVE: LivePart<ReturnType<typeof asLensReading> & object> = {
  experiment: convergingLens.id,
  parse: asLensReading,
  target: convergingLens.objectDistances.length,
  tiles: (r) => [
    { id: "u", value: r.u, unit: "cm", digits: 1 },
    { id: "v", value: r.v, unit: "cm", digits: 1 },
  ],
  note: (a, b) => ({ key: "lab.live.why.lens", params: { a: sum(a.u, a.v), b: sum(b.u, b.v) } }),
};

export const PINS_LIVE: LivePart<ReturnType<typeof asPinsReading> & object> = {
  experiment: lensPins.id,
  parse: asPinsReading,
  target: lensPins.objectDistances.length,
  tiles: (r) => [
    { id: "x", value: r.x, unit: "cm", digits: 1 },
    { id: "y", value: r.y, unit: "cm", digits: 1 },
  ],
  note: (a, b) => ({ key: "lab.live.why.pins", params: { a: sum(a.x, a.y), b: sum(b.x, b.y) } }),
};

export const WATER_LIVE: LivePart<ReturnType<typeof asMixturesReading> & object> = {
  experiment: methodOfMixtures.id,
  parse: asMixturesReading,
  target: methodOfMixtures.volumes.length,
  tiles: (r) => [
    { id: "V", value: r.volume, unit: "cm³", digits: 0 },
    { id: "start", value: r.start, unit: "°C", digits: 1 },
    { id: "highest", value: r.highest, unit: "°C", digits: 1 },
    { id: "rise", value: r.highest - r.start, unit: "°C", digits: 1 },
  ],
  note: () => ({ key: "lab.live.why.method-of-mixtures" }),
};

export const SOLID_LIVE: LivePart<ReturnType<typeof asSolidReading> & object> = {
  experiment: hotSolid.id,
  parse: asSolidReading,
  tiles: (r) => [
    { id: "m", value: r.solid, unit: "g", digits: 1 },
    { id: "start", value: r.start, unit: "°C", digits: 1 },
    { id: "highest", value: r.highest, unit: "°C", digits: 1 },
    { id: "rise", value: r.highest - r.start, unit: "°C", digits: 1 },
  ],
  note: () => ({ key: "lab.live.why.method-of-mixtures-solid" }),
};

/** Every practical's part, for the tests; a lab imports its own by name. */
export const LIVE_PARTS = [
  PENDULUM_LIVE,
  OHMS_LAW_LIVE,
  LENS_LIVE,
  PINS_LIVE,
  WATER_LIVE,
  SOLID_LIVE,
] as const;
