// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-pins) and loads no other practical's code.
import { asPinsReading, lensPins } from "./converging-lens-pins";
import type { LivePart } from "./live-tiles";

/** 1/x + 1/y in cm⁻¹, as the sentence gives it: the same in a careful run, 1/f. */
const sum = (x: number, y: number) => (1 / x + 1 / y).toFixed(4);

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
