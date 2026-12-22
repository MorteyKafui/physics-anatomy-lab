// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for the method of
// mixtures, in their own module: its lab imports them by path and loads them after the bench.
import { fixed, type BenchLabels } from "./bench-labels";
import { correctMixturesBench, methodOfMixtures, mixturesPeak } from "./method-of-mixtures";

/** The careful run with 50 cm³ of cold water, and the same run unstirred, or with the lid off. */
const careful = correctMixturesBench(50);
const best = mixturesPeak(careful);
const unstirred = mixturesPeak({ ...careful, stirring: false });
const lidOff = mixturesPeak({ ...careful, covered: false });
const deg = (c: number) => fixed(c, 1);

export const WATER_LABELS: BenchLabels = {
  experiment: methodOfMixtures.id,
  labels: {
    measure: [
      {
        id: "lid",
        part: "calorimeter",
        at: [0.2, 0.12],
        good: { theta: deg(best.temperature) },
        bad: { theta: deg(lidOff.temperature) },
      },
      {
        id: "stir",
        part: "stirrer",
        at: [0.5, 0.2],
        good: { theta: deg(best.temperature), s: fixed(best.at, 0) },
        bad: { theta: deg(unstirred.temperature), min: fixed(unstirred.at / 60, 0) },
      },
    ],
  },
  tricky: ["measure", "analyse"],
  minutes: {
    question: 1,
    predict: 1,
    build: 4,
    check: 2,
    measure: 10,
    tabulate: 3,
    plot: 7,
    analyse: 7,
    conclude: 1,
    report: 4,
  },
};
