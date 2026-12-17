// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-ohms-law) and loads no other practical's code.
import type { LivePart } from "./live-tiles";
import { ohmsLaw } from "./ohms-law";
import { asOhmsLawReading } from "./ohms-law-table";

export const OHMS_LAW_LIVE: LivePart<ReturnType<typeof asOhmsLawReading> & object> = {
  experiment: ohmsLaw.id,
  parse: asOhmsLawReading,
  // The question's readings: one with the jockey lifted (PJ = 0), then each jockey place.
  target: ohmsLaw.jockeyPositions.length + 1,
  tiles: (r) => [
    { id: "PJ", value: r.pj * 100, unit: "cm", digits: 1 },
    { id: "I", value: r.current, unit: "A", digits: 2 },
    { id: "V", value: r.voltage, unit: "V", digits: 2 },
  ],
  note: () => ({ key: "lab.live.why.ohms-law" }),
};
