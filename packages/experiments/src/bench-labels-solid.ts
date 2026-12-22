// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for the hot solid,
// in their own module: its lab imports them by path and loads them after the bench.
import { specificHeatCapacityFromMixture } from "@pa/physics";

import { fixed, type BenchLabels } from "./bench-labels";
import { methodOfMixtures } from "./method-of-mixtures";
import {
  correctSolidBench,
  hotSolid,
  labSolidWorld,
  solidPeak,
  type SolidBench,
} from "./method-of-mixtures-solid";

/** A copper solid, as the worked solution has it. */
const careful = correctSolidBench(labSolidWorld(hotSolid.metals[0]));
/** c as the student works it out from the highest temperature, with the question's values. */
function cFrom(bench: SolidBench): number {
  const M = methodOfMixtures;
  return specificHeatCapacityFromMixture({
    solidMass: hotSolid.solidMass / 1000,
    solidTemperature: hotSolid.boiling,
    waterMass: hotSolid.water / 1000,
    calorimeterMass: M.calorimeter.mass,
    calorimeterSpecificHeatCapacity: hotSolid.given.calorimeter,
    initialTemperature: M.room,
    finalTemperature: solidPeak(bench).temperature,
    waterSpecificHeatCapacity: hotSolid.given.water,
  });
}
const transfer = careful.transfer!;
const shaken = cFrom(careful);
const notShaken = cFrom({ ...careful, transfer: { ...transfer, shaken: false } });

export const SOLID_LABELS: BenchLabels = {
  experiment: hotSolid.id,
  labels: {
    measure: [
      {
        id: "shake",
        part: "calorimeter",
        at: [0.5, 0.15],
        good: { c: fixed(shaken, 0) },
        bad: { c: fixed(notShaken, 0) },
      },
    ],
  },
  tricky: ["measure", "analyse"],
  minutes: {
    question: 1,
    predict: 2,
    build: 5,
    check: 2,
    measure: 13,
    tabulate: 4,
    plot: 5,
    analyse: 7,
    conclude: 2,
    report: 4,
  },
};
