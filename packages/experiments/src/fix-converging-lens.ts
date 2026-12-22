/**
 * Fix the experiment for the two converging-lens practicals (design/mockups/FixExperiment.dc.html):
 * the image on a screen, and the two pins. Both find f from u and v, f = uv ⁄ (u + v), worked out
 * by packages/physics; each mistake is a change to u or v by a distance the lab itself uses: a
 * holder's half-width, the sharp range of the lab's lens, the rule's parallax.
 */
import { METRE_RULE, parallaxShift } from "@pa/instruments";
import { focalLengthFromDistances, imageDistance, sharpRange } from "@pa/physics";

import { convergingLens } from "./converging-lens";
import { lensPins } from "./converging-lens-pins";
import type { FixCause, FixPractical } from "./fix-the-experiment";

export interface LensNumbers {
  /** u and v, m, as the student read them. */
  readonly u: number;
  readonly v: number;
}

const F = convergingLens.lens.focalLength;
const EDGE = convergingLens.holderHalfWidth;
const at = (u: number): LensNumbers => ({ u, v: imageDistance(u, F) });

/** How far past no parallax the search pin was left in the question's story, m. */
export const PARALLAX_LEFT = 0.02;

/** Reading the rule from well to one side, °. */
const STEEP_VIEW_DEG = 30;

const lensTiles = ({ u, v }: LensNumbers) => [
  { id: "u", value: u * 100, unit: "cm", digits: 1 },
  { id: "v", value: v * 100, unit: "cm", digits: 1 },
  { id: "f", value: focalLengthFromDistances(u, v) * 100, unit: "cm", digits: 1 },
];

const edges: FixCause<LensNumbers>[] = [
  {
    // Both read at the holders' far edges, each a half-width past the centre mark.
    id: "far-edges",
    step: "measure",
    apply: ({ u, v }) => ({ u: u + EDGE, v: v + EDGE }),
  },
  {
    id: "near-edges",
    step: "measure",
    apply: ({ u, v }) => ({ u: u - EDGE, v: v - EDGE }),
  },
  { id: "far-edge-v", step: "measure", apply: ({ u, v }) => ({ u, v: v + EDGE }) },
  {
    id: "rule-at-angle",
    step: "measure",
    apply: ({ u, v }) => ({
      u,
      v: v + parallaxShift(METRE_RULE.pointerHeight ?? 0, STEEP_VIEW_DEG) / 100,
    }),
  },
];

export const LENS_FIX: FixPractical<LensNumbers> = {
  experiment: convergingLens.id,
  right: at(0.3),
  tiles: lensTiles,
  causes: [
    ...edges,
    {
      // The screen stopped at the far end of the range where the image still looks sharp.
      id: "blurred-image",
      step: "measure",
      apply: ({ u, v }) => {
        const range = sharpRange(u, F, convergingLens.lens.aperture, convergingLens.sharpness);
        return { u, v: range ? range.to : v };
      },
    },
  ],
  questions: [
    {
      id: "lens-long",
      answer: "far-edges",
      choices: ["far-edges", "far-edge-v", "blurred-image", "rule-at-angle"],
    },
    {
      id: "lens-short",
      answer: "near-edges",
      choices: ["far-edges", "near-edges", "blurred-image", "rule-at-angle"],
    },
    {
      id: "lens-one-edge",
      answer: "far-edge-v",
      choices: ["far-edges", "far-edge-v", "blurred-image", "rule-at-angle"],
      right: at(0.25),
    },
  ],
};

/** The two pins: the same lens and holders; the search pin left where parallax is not yet gone. */
export const PINS_FIX: FixPractical<LensNumbers> = {
  experiment: lensPins.id,
  right: at(0.3),
  tiles: lensTiles,
  causes: [
    ...edges,
    {
      // The question's story: the search pin left 2.0 cm beyond no parallax, where the image still
      // moves against it as the head moves.
      id: "parallax-left",
      step: "measure",
      apply: ({ u, v }) => ({ u, v: v + PARALLAX_LEFT }),
    },
  ],
  questions: [
    {
      id: "pins-long",
      answer: "far-edges",
      choices: ["rule-at-angle", "far-edges", "near-edges", "far-edge-v"],
    },
    {
      id: "pins-parallax",
      answer: "parallax-left",
      choices: ["far-edge-v", "near-edges", "parallax-left", "rule-at-angle"],
    },
    {
      id: "pins-short",
      answer: "near-edges",
      choices: ["near-edges", "parallax-left", "far-edges", "rule-at-angle"],
      right: at(0.25),
    },
  ],
};
