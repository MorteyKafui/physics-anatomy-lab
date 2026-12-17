// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-lens) and loads no other practical's code.
import { convergingLens } from "./converging-lens";
import { asLensReading } from "./converging-lens-bench";
import type { LivePart } from "./live-tiles";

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
