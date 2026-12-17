// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-water) and loads no other practical's code.
import type { LivePart } from "./live-tiles";
import { asMixturesReading, methodOfMixtures } from "./method-of-mixtures";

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
