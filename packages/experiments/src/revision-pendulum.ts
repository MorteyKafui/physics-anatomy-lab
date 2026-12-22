/**
 * The simple pendulum's revision sheet (revision-sheet.ts). Every number is worked out from the
 * physics for the room's g, or is a stated fact of the lab: the stopwatch's reaction time and the
 * instruments' least counts.
 */
import { ANTICIPATED_EVENT, DEFAULT_ENVIRONMENT, METRE_RULE } from "@pa/instruments";

import { FIX_WIDE_SWING_DEG, PENDULUM_FIX } from "./fix-pendulum";
import { pendulumSheet, SHEET_LENGTHS } from "./pendulum-sheets";
import { causeEffect, percent, printed, type RevisionPractical } from "./revision-sheet";
import { simplePendulum } from "./simple-pendulum";

const g = DEFAULT_ENVIRONMENT.g;
const m = pendulumSheet(g);
const careful = PENDULUM_FIX.tiles(PENDULUM_FIX.right).find((t) => t.id === "g")!;

export const PENDULUM_REVISION: RevisionPractical<unknown> = {
  experiment: simplePendulum.id,
  copy: "simple-pendulum",
  fix: PENDULUM_FIX as RevisionPractical<unknown>["fix"],
  results: [{ id: "g", as: "percent" }],
  params: {
    slope: printed(m.slope, 3, "sf"),
    length: printed(m.length, 3),
    first: printed(SHEET_LENGTHS[0]!, 1),
    last: printed(SHEET_LENGTHS.at(-1)!, 1),
    swings: m.swings,
    g: printed(g, 2),
    careful: printed(careful.value, careful.digits),
    angle: m.amplitudeDeg,
  },
  numbers: [
    {
      id: "period",
      value: `${printed(m.period, 3, "sf")} s`,
      params: { length: printed(m.length, 3) },
    },
    { id: "slope", value: `${printed(m.slope, 3, "sf")} s² m⁻¹`, params: { g: printed(g, 2) } },
    {
      id: "countFromOne",
      value: `${percent(m.countFromOne / 100)}%`,
      params: { timed: m.swings - 1, swings: m.swings },
    },
    {
      id: "wideSwing",
      value: `${percent(causeEffect(PENDULUM_FIX, "wide-swing", "g"))}%`,
      params: { angle: FIX_WIDE_SWING_DEG },
    },
    {
      id: "reaction",
      value: `${ANTICIPATED_EVENT.meanDelay} s`,
      params: {
        swings: m.swings,
        share: printed((ANTICIPATED_EVENT.meanDelay / m.timeForSwings) * 100, 1),
      },
    },
    {
      id: "leastCounts",
      value: `${simplePendulum.stopwatch.resolution} s · ${METRE_RULE.resolution} cm`,
    },
  ],
  precautions: ["angle", "mark", "cork", "repeat", "plane"].map((p) => ({
    key: `experiments.simple-pendulum.tips.${p}`,
  })),
  sources: [
    { key: "report.gen.source.reaction" },
    { key: "report.gen.source.centre" },
    { key: "report.gen.source.countFromOne" },
    { key: "report.gen.source.threadOnClamp" },
  ],
};
