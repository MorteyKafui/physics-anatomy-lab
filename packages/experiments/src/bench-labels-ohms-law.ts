// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for Ohm's law, in
// their own module: its lab imports them by path and loads them after the bench.
import { fitLine } from "@pa/analysis";
import { polarise, terminalPdReadings } from "@pa/physics";

import { fixed, type BenchLabels } from "./bench-labels";
import { ohmsLaw } from "./ohms-law";

const O = ohmsLaw;
/** Each reading takes this long with the key closed, and this long passes before the next, s. */
const READING_S = 20;
const BETWEEN_S = 40;

/**
 * The five lengths the question sets, taken in turn, the line through I against V, and the cell's
 * E and r from it: with the key opened between readings, or left closed all the way, while the
 * cells polarise (terminal-pd.ts).
 */
export function keyRun(keyLeftClosed: boolean): { emf: number; r: number } {
  const setup = {
    internalResistance: O.cell.internalResistance,
    resistor: O.resistor,
    wireResistance: O.wire.resistance,
    wireLength: O.wire.length,
    ammeterResistance: O.ammeter.resistance,
    voltmeterResistance: O.voltmeter.resistance,
    keyClosed: true,
  };
  let vp = 0;
  const points = O.jockeyPositions.map((jockey) => {
    const before = terminalPdReadings({ ...setup, emf: O.cell.emf - vp, jockey });
    vp = polarise(vp, before.cellCurrent, READING_S, O.polarisation);
    const read = terminalPdReadings({ ...setup, emf: O.cell.emf - vp, jockey });
    vp = polarise(vp, keyLeftClosed ? read.cellCurrent : 0, BETWEEN_S, O.polarisation);
    return { x: read.current, y: read.voltage };
  });
  const line = fitLine(points);
  return { emf: line.intercept, r: -line.slope };
}

const opened = keyRun(false);
const closed = keyRun(true);

export const OHMS_LAW_LABELS: BenchLabels = {
  experiment: O.id,
  labels: {
    measure: [
      {
        id: "key",
        part: "key",
        good: { r: fixed(opened.r, 2), E: fixed(opened.emf, 2) },
        bad: { r: fixed(closed.r, 2), E: fixed(closed.emf, 2) },
      },
    ],
  },
  tricky: ["build", "measure"],
  minutes: {
    question: 1,
    predict: 2,
    build: 8,
    check: 3,
    measure: 12,
    tabulate: 5,
    plot: 10,
    analyse: 6,
    conclude: 2,
    report: 5,
  },
};
