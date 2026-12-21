/**
 * The converging lens with two pins' revision sheet (revision-sheet.ts). Every number is worked
 * out by the exact lens model and the approved way of looking, or is a stated fact of the lab: a
 * holder's half-width and the rule's least count.
 */
import { METRE_RULE } from "@pa/instruments";

import { convergingLens } from "./converging-lens";
import { lensPins } from "./converging-lens-pins";
import { pinsSheet } from "./converging-lens-pins-sheets";
import { PARALLAX_LEFT, PINS_FIX } from "./fix-converging-lens";
import { causeEffect, percent, printed, type RevisionPractical } from "./revision-sheet";

const m = pinsSheet();
const cm = (metres: number, digits = 1) => printed(metres * 100, digits);

export const PINS_REVISION: RevisionPractical<unknown> = {
  experiment: lensPins.id,
  copy: "lens",
  fix: PINS_FIX as RevisionPractical<unknown>["fix"],
  results: [{ id: "f", as: "unit" }],
  params: {
    lens: cm(m.focalLength),
    f: cm(m.slope),
    first: cm(m.points[0]!.x, 0),
    last: cm(m.points.at(-1)!.x, 0),
    count: m.points.length,
  },
  numbers: [
    { id: "f", value: `${cm(m.slope)} cm`, params: { lens: cm(m.focalLength) } },
    { id: "stretch", value: `${cm(m.stretch)} cm`, params: { x: cm(m.points[0]!.x, 0) } },
    {
      id: "parallaxLeft",
      value: `${percent(causeEffect(PINS_FIX, "parallax-left", "f"))}%`,
      params: { cm: cm(PARALLAX_LEFT) },
    },
    {
      id: "edges",
      value: `${percent(causeEffect(PINS_FIX, "far-edges", "f"))}%`,
      params: { cm: cm(convergingLens.holderHalfWidth) },
    },
    { id: "eye", value: `${cm(m.eyeBehind, 0)} cm` },
    { id: "leastCount", value: `${METRE_RULE.resolution} cm` },
  ],
  precautions: ["tips", "eye", "parallax", "centre", "clean", "repeat"].map((p) => ({
    key: `experiments.converging-lens-pins.report.precaution.${p}`,
  })),
  sources: [
    {
      key: "experiments.converging-lens-pins.report.source.leastCount",
      params: { cm: METRE_RULE.resolution },
    },
    { key: "experiments.converging-lens-pins.report.source.parallaxLeft" },
    { key: "experiments.converging-lens-pins.report.source.tipsOff" },
    { key: "experiments.converging-lens-pins.report.source.aberration" },
  ],
};
