// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for the converging
// lens with two pins, in their own module: its lab imports them by path and loads them after the
// bench.
import {
  focalLengthFromDistances,
  lensForFocalLength,
  noParallax,
  parallaxLeft,
} from "@pa/physics";

import { fixed, type BenchLabels } from "./bench-labels";
import { convergingLens } from "./converging-lens";
import { lensPins } from "./converging-lens-pins";

const L = convergingLens.lens;
const lens = lensForFocalLength(L.focalLength, L.index, L.aperture, L.edge);
/** The object pin at 30 cm; the search pin where no parallax is left, and 2 cm short of it. */
const u = 0.3;
const best = noParallax(lens, u, lensPins.view);
const short = 0.28;
/** How far apart the tips still look as the head moves, in minutes of arc. */
const apart = (parallaxLeft(lens, u, short, lensPins.view) * 180 * 60) / Math.PI;
const cm = (m: number) => fixed(m * 100, 1);

export const PINS_LABELS: BenchLabels = {
  experiment: "converging-lens-pins",
  labels: {
    measure: [
      {
        id: "parallax",
        part: "pin-search",
        at: [0.5, 0.2],
        good: { v: cm(best.at), f: cm(focalLengthFromDistances(u, best.at)) },
        bad: {
          v: cm(short),
          apart: fixed(apart, 0),
          f: cm(focalLengthFromDistances(u, short)),
        },
      },
    ],
  },
  tricky: ["measure", "analyse"],
  minutes: {
    question: 1,
    predict: 2,
    build: 4,
    check: 2,
    measure: 15,
    tabulate: 5,
    plot: 10,
    analyse: 8,
    conclude: 2,
    report: 5,
  },
};
