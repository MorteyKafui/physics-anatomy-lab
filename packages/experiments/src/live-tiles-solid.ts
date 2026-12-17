// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-solid) and loads no other practical's code.
import type { LivePart } from "./live-tiles";
import { asSolidReading, hotSolid } from "./method-of-mixtures-solid";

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
