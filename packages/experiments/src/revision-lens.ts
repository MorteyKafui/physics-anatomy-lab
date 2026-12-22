/**
 * The converging lens's revision sheet (revision-sheet.ts). Every number is worked out by the
 * exact lens model on the approved lens, or is a stated fact of the lab: a holder's half-width and
 * the rule's least count.
 */
import { METRE_RULE } from "@pa/instruments";

import { convergingLens } from "./converging-lens";
import { lensSheet } from "./converging-lens-sheets";
import { LENS_FIX } from "./fix-converging-lens";
import { causeEffect, percent, printed, type RevisionPractical } from "./revision-sheet";

const m = lensSheet();
const cm = (metres: number, digits = 1) => printed(metres * 100, digits);

export const LENS_REVISION: RevisionPractical<unknown> = {
  experiment: convergingLens.id,
  copy: "lens",
  fix: LENS_FIX as RevisionPractical<unknown>["fix"],
  results: [{ id: "f", as: "unit" }],
  params: {
    lens: cm(m.focalLength),
    m1: printed(m.m1 / 100, 4),
    m2: printed(m.m2 / 100, 4),
    f: cm(m.f),
    first: cm(m.points[0]!.u, 0),
    last: cm(m.points.at(-1)!.u, 0),
    count: m.points.length,
  },
  numbers: [
    { id: "f", value: `${cm(m.f)} cm`, params: { lens: cm(m.focalLength) } },
    { id: "intercepts", value: `${printed(m.m1 / 100, 4)} · ${printed(m.m2 / 100, 4)} cm⁻¹` },
    { id: "sharpRange", value: `${cm(m.sharpRange)} cm`, params: { u: cm(m.points[0]!.u, 0) } },
    {
      id: "edges",
      value: `${percent(causeEffect(LENS_FIX, "far-edges", "f"))}%`,
      params: { cm: cm(convergingLens.holderHalfWidth) },
    },
    { id: "halfWidth", value: `${cm(convergingLens.holderHalfWidth)} cm` },
    { id: "leastCount", value: `${METRE_RULE.resolution} cm` },
  ],
  precautions: ["coaxial", "sharp", "centre", "parallax", "clean", "repeat"].map((p) => ({
    key: `experiments.converging-lens.report.precaution.${p}`,
  })),
  sources: [
    {
      key: "experiments.converging-lens.report.source.leastCount",
      params: { cm: METRE_RULE.resolution },
    },
    { key: "experiments.converging-lens.report.source.blurred" },
    { key: "experiments.converging-lens.report.source.atAngle" },
    { key: "experiments.converging-lens.report.source.aberration" },
  ],
};
