/**
 * Fix the experiment for Ohm's law and the potentiometer (design/mockups/FixExperiment.dc.html).
 * The readings are the lab's own bench at its five jockey positions, solved by packages/physics,
 * with the parts at their nominal values. E and r come from the line through I against V, as the
 * student finds them: the slope is −1 ⁄ r and the line meets the V axis at E.
 */
import { fitLine } from "@pa/analysis";
import { polarise } from "@pa/physics";

import type { FixPractical } from "./fix-the-experiment";
import {
  correctBench,
  ohmsLaw,
  trueReadings,
  type BenchState,
  type OhmsLawWorld,
} from "./ohms-law";

/** One reading: the voltmeter's V and the ammeter's I, as the student recorded them. */
export interface OhmsReading {
  readonly V: number;
  readonly I: number;
}

export interface OhmsNumbers {
  readonly readings: readonly OhmsReading[];
}

/** The bench with every part at its nominal value. */
const WORLD: OhmsLawWorld = {
  emf: ohmsLaw.cell.emf,
  internalResistance: ohmsLaw.cell.internalResistance,
  resistor: ohmsLaw.resistor,
  wireResistance: ohmsLaw.wire.resistance,
  wireLength: ohmsLaw.wire.length,
  ammeter: ohmsLaw.ammeter,
  voltmeter: ohmsLaw.voltmeter,
};

/** The readings at the question's jockey positions, from a bench changed by `change`. */
function readingsOf(change: (bench: BenchState, i: number) => BenchState = (b) => b) {
  return ohmsLaw.jockeyPositions.map((pj, i) => {
    const r = trueReadings(WORLD, change(correctBench(pj), i));
    if (!r.ok) throw new RangeError(`the bench is unsafe at PJ = ${pj} m`);
    return { V: r.voltage, I: r.current };
  });
}

/** E and r from the line through the readings. */
function line(readings: readonly OhmsReading[]) {
  const { slope, intercept } = fitLine(readings.map((r) => ({ x: r.V, y: r.I })));
  return { E: -intercept / slope, r: -1 / slope };
}

const shift = (n: OhmsNumbers, dV: number, dI: number): OhmsNumbers => ({
  readings: n.readings.map((r) => ({ V: r.V + dV, I: r.I + dI })),
});

export const OHMS_LAW_FIX: FixPractical<OhmsNumbers> = {
  experiment: ohmsLaw.id,
  right: { readings: readingsOf() },
  tiles: ({ readings }) => {
    const { E, r } = line(readings);
    return [
      { id: "E", value: E, unit: "V", digits: 2 },
      { id: "r", value: r, unit: "Ω", digits: 2 },
    ];
  },
  causes: [
    {
      // A voltmeter whose needle rests one division above zero: every V reads one division high.
      id: "voltmeter-zero",
      step: "check",
      apply: (n) => shift(n, ohmsLaw.voltmeter.resolution, 0),
    },
    {
      id: "ammeter-zero",
      step: "check",
      apply: (n) => shift(n, 0, ohmsLaw.ammeter.resolution),
    },
    {
      // The key left closed: the cell polarises for the coach's limit before each reading and
      // never recovers. The readings go up in current, so the e.m.f. falls most where I is
      // largest: the line tilts, and r and E both come out high.
      id: "key-left-closed",
      step: "measure",
      apply: () => {
        let vp = 0;
        return {
          readings: readingsOf((bench) => {
            const now = trueReadings(WORLD, { ...bench, polarisation: vp });
            const current = now.ok ? now.current : 0;
            vp = polarise(vp, current, ohmsLaw.keyClosedLimit, ohmsLaw.polarisation);
            return { ...bench, polarisation: vp };
          }),
        };
      },
    },
    {
      // A scraped wire changes where each reading falls on the line, not the line: the cell's
      // I = (E − V) ⁄ r holds whatever is outside it.
      id: "scraped-wire",
      step: "measure",
      apply: () => ({
        readings: readingsOf((bench) => ({ ...bench, scrapes: [[0, ohmsLaw.wire.length]] })),
      }),
    },
  ],
  questions: [
    {
      id: "ohms-e-high",
      result: "E",
      answer: "voltmeter-zero",
      choices: ["voltmeter-zero", "scraped-wire", "key-left-closed", "ammeter-zero"],
    },
    {
      // A zero error moves the line without tilting it, so only the polarising cell changes r.
      id: "ohms-r-high",
      result: "r",
      answer: "key-left-closed",
      choices: ["ammeter-zero", "key-left-closed", "voltmeter-zero", "scraped-wire"],
    },
    {
      id: "ohms-e-slightly-high",
      result: "E",
      answer: "ammeter-zero",
      choices: ["scraped-wire", "voltmeter-zero", "ammeter-zero", "key-left-closed"],
    },
  ],
};
