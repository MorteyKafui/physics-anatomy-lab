/** The gliders' puzzles (ADR 0071): what is in the box, and which one goes faster when pushed apart. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, massesOf, readingsOf, type CollisionState } from "./model";

const APART: CollisionState = { ...INITIAL, left: 600, right: 200, bumper: "thread" };

export const COLLISION_PUZZLES: readonly Puzzle<CollisionState>[] = [
  {
    kind: "hidden",
    id: "box",
    name: t("co.puzzle.box"),
    ask: t("co.puzzle.box.ask"),
    // None of them is a glider with whole slabs.
    secrets: [270, 330, 380, 460, 530],
    start: (right) => ({ ...INITIAL, leftSpeed: 0.6, right, boxed: true }),
    answer: (s) => s.right,
    label: t("co.puzzle.box.label"),
    unit: t("co.unit.g"),
    unitName: t("co.unit.gName"),
    spec: { min: 1, max: 5000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // Speeds read to a hundredth, as they are said at the end of a run.
    within: 20,
    hints: [
      t("co.puzzle.box.hint.speeds"),
      t("co.puzzle.box.hint.swap"),
      t("co.puzzle.box.hint.all"),
    ],
    why: (s) => {
      // Worked with the right one at rest, whatever it was doing.
      const now = { ...s, rightSpeed: 0, bumper: "spring" as const };
      const { before, after } = readingsOf(now);
      return t("co.puzzle.box.why", {
        lost: (massesOf(now)[0] * (before[0] - after[0])).toFixed(3),
        v: after[1].toFixed(2),
        g: String(s.right),
      });
    },
    hides: {
      controls: ["right"],
      layers: ["momenta", "centre"],
      graph: { but: "velocity" },
      watch: true,
    },
  },
  {
    kind: "guess",
    id: "faster",
    name: t("co.puzzle.faster"),
    ask: t("co.puzzle.faster.ask"),
    from: { ...APART, left: 200, right: 200 },
    to: APART,
    options: [
      { id: "left", label: t("co.puzzle.faster.left") },
      { id: "same", label: t("co.puzzle.faster.same") },
      { id: "right", label: t("co.puzzle.faster.right") },
    ],
    right: "right",
    why: t("co.puzzle.faster.why"),
    go: true,
  },
];
