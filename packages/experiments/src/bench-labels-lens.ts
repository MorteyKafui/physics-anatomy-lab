// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for the converging
// lens, in their own module: its lab imports them by path and loads them after the bench.
import { focalLengthFromDistances, imageDistance, sharpRange } from "@pa/physics";

import { fixed, type BenchLabels } from "./bench-labels";
import { convergingLens } from "./converging-lens";

const L = convergingLens.lens;
/** The object at 30 cm from the lens: the image is sharpest at v, and looks sharp a little either side. */
const u = 0.3;
const v = imageDistance(u, L.focalLength);
const range = sharpRange(u, L.focalLength, L.aperture, convergingLens.sharpness)!;
const cm = (m: number) => fixed(m * 100, 1);

export const LENS_LABELS: BenchLabels = {
  experiment: convergingLens.id,
  labels: {
    measure: [
      {
        id: "sharp",
        part: "screen",
        at: [0.5, 0.35],
        // Moving the screen both ways and taking the middle finds the sharpest place; stopping at
        // the first image that looks sharp, coming in from further away, stops at the far end.
        good: { u: cm(u), v: cm(v), f: cm(focalLengthFromDistances(u, v)) },
        bad: { u: cm(u), v: cm(range.to), f: cm(focalLengthFromDistances(u, range.to)) },
      },
    ],
  },
  tricky: ["measure", "analyse"],
  minutes: {
    question: 1,
    predict: 2,
    build: 4,
    check: 2,
    measure: 12,
    tabulate: 5,
    plot: 10,
    analyse: 8,
    conclude: 2,
    report: 5,
  },
};
