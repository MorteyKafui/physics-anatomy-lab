/**
 * Fix the experiment for the simple pendulum (design/mockups/FixExperiment.dc.html). The numbers
 * are the lab's own: l = 0.800 m, 20 swings at the bench's 8°, in the default room's g. Each
 * mistake is a change to l or to t, and g = 4π²l ⁄ T² is worked out by packages/physics.
 */
import { ANTICIPATED_EVENT, DEFAULT_ENVIRONMENT, METRE_RULE, parallaxShift } from "@pa/instruments";
import { gFromPeriod, recordedPeriod } from "@pa/physics";

import type { FixPractical } from "./fix-the-experiment";
import { benchPeriod, simplePendulum } from "./simple-pendulum";

export interface PendulumNumbers {
  /** l, m. */
  readonly length: number;
  /** t for the swings counted, s. */
  readonly time: number;
}

const G = DEFAULT_ENVIRONMENT.g;
const N = simplePendulum.swings;
const L = simplePendulum.length;
const T = benchPeriod(G, L);

/** A swing well past the first precaution's limit, as students let a bob go from the side, °. */
export const FIX_WIDE_SWING_DEG = 30;
/** Reading the rule from well above the mark, °. */
const STEEP_VIEW_DEG = 30;

export const PENDULUM_FIX: FixPractical<PendulumNumbers> = {
  experiment: simplePendulum.id,
  right: { length: L, time: N * T },
  tiles: ({ length, time }) => {
    const period = time / N;
    return [
      { id: "length", value: length, unit: "m", digits: 3 },
      { id: "time", value: time, unit: "s", digits: 2 },
      { id: "period", value: period, unit: "s", digits: 3 },
      { id: "g", value: gFromPeriod(length, period), unit: "m s⁻²", digits: 2 },
    ];
  },
  causes: [
    {
      // "1" on release: only N − 1 swings are timed, but t is still divided by N.
      id: "count-from-one",
      step: "measure",
      apply: (n) => ({ ...n, time: N * recordedPeriod(n.time / N, N, 1) }),
    },
    {
      // Counting on past N: N + 1 swings timed and divided by N.
      id: "count-one-over",
      step: "measure",
      apply: (n) => ({ ...n, time: ((N + 1) * n.time) / N }),
    },
    {
      id: "wide-swing",
      step: "measure",
      apply: (n) => ({ ...n, time: N * benchPeriod(G, n.length, FIX_WIDE_SWING_DEG) }),
    },
    {
      // Starting the stopwatch late by a slow press (mean plus two spreads) and stopping on time.
      id: "late-start",
      step: "measure",
      apply: (n) => ({
        ...n,
        time: n.time - (ANTICIPATED_EVENT.meanDelay + 2 * ANTICIPATED_EVENT.delaySd),
      }),
    },
    {
      // The rule read from above: its marks stand off the thread by the rule's thickness.
      id: "rule-from-above",
      step: "measure",
      apply: (n) => ({
        ...n,
        length: n.length + parallaxShift(METRE_RULE.pointerHeight ?? 0, STEEP_VIEW_DEG) / 100,
      }),
    },
    {
      // The period does not depend on the bob's mass: a heavier bob changes nothing.
      id: "heavier-bob",
      step: "build",
      apply: (n) => n,
    },
  ],
  questions: [
    {
      id: "pendulum-high",
      answer: "count-from-one",
      choices: ["count-from-one", "wide-swing", "late-start", "rule-from-above"],
    },
    {
      id: "pendulum-low",
      answer: "wide-swing",
      choices: ["count-from-one", "heavier-bob", "wide-swing", "late-start"],
    },
    {
      id: "pendulum-very-low",
      answer: "count-one-over",
      choices: ["wide-swing", "count-one-over", "count-from-one", "heavier-bob"],
    },
  ],
};
