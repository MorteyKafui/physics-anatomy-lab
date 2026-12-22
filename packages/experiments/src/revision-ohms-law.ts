/**
 * Ohm's law and the potentiometer's revision sheet (revision-sheet.ts). Every number is worked out
 * by the circuit solver on the lab's bench, with the meters' own resistances in, or is a stated
 * fact of the lab: the meters' least counts.
 */
import { OHMS_LAW_FIX } from "./fix-ohms-law";
import { ohmsLaw } from "./ohms-law";
import { ohmsLawSheet } from "./ohms-law-sheets";
import { causeEffect, percent, printed, type RevisionPractical } from "./revision-sheet";

const m = ohmsLawSheet();
const cm = (pj: number) => (pj * 100).toFixed(0);
const last = m.points.at(-1)!;

export const OHMS_LAW_REVISION: RevisionPractical<unknown> = {
  experiment: ohmsLaw.id,
  copy: "ohms-law",
  fix: OHMS_LAW_FIX as RevisionPractical<unknown>["fix"],
  results: [
    { id: "r", as: "percent" },
    { id: "E", as: "unit" },
  ],
  params: {
    slope: printed(m.slope, 3, "sf"),
    intercept: printed(m.intercept, 3),
    first: cm(m.positions[0]!),
    last: cm(m.positions.at(-1)!),
    count: m.positions.length,
    R: printed(m.resistor, 0),
  },
  numbers: [
    { id: "E", value: `${printed(m.intercept, 2)} V` },
    { id: "r", value: `${printed(m.r, 2)} Ω`, params: { slope: printed(m.slope, 3, "sf") } },
    {
      id: "lost",
      value: `${printed(m.lostVolts, 2)} V`,
      params: { pj: cm(last.pj), I: printed(last.y, 2) },
    },
    { id: "keyClosed", value: `${percent(causeEffect(OHMS_LAW_FIX, "key-left-closed", "r"))}%` },
    { id: "leastCounts", value: `${m.ammeter.resolution} A · ${m.voltmeter.resolution} V` },
    {
      id: "noContact",
      value: `${printed(m.noContact.x, 2)} V`,
      params: { I: printed(m.noContact.y, 2) },
    },
  ],
  precautions: ["key", "jockey", "parallax", "connections", "repeat"].map((p) => ({
    key: `experiments.ohms-law.report.precaution.${p}`,
  })),
  sources: [
    {
      key: "experiments.ohms-law.report.source.leastCount",
      params: { amps: m.ammeter.resolution, volts: m.voltmeter.resolution },
    },
    { key: "experiments.ohms-law.report.source.voltmeter" },
    { key: "experiments.ohms-law.report.source.contact" },
    { key: "experiments.ohms-law.report.source.keyLeftClosed" },
  ],
};
