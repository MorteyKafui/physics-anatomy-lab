/** The tube's puzzle (ADR 0071): the note of a fork with no number on it. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";

import type { Puzzle } from "../_screen/puzzle";
import { BENCH, readingsOf, type TubeBench } from "./model";

const cm = (m: number) => (m * 100).toFixed(1);

export const TUBE_PUZZLES: readonly Puzzle<TubeBench>[] = [
  {
    kind: "hidden",
    id: "fork",
    name: t("rt.puzzle"),
    ask: t("rt.puzzle.ask"),
    // None is in the school set, and each has two booms in the tube.
    secrets: [300, 360, 405, 450, 495, 560],
    start: (fork) => ({ ...BENCH, airColumn: 6, fork, unmarked: true }),
    answer: (s) => s.fork,
    label: t("rt.puzzle.label"),
    unit: t("rt.unit.hz"),
    unitName: t("rt.unit.hzName"),
    spec: { min: 50, max: 2000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // Two lengths each read to a couple of millimetres.
    within: 8,
    hints: [t("rt.puzzle.hint.booms"), t("rt.puzzle.hint.half"), t("rt.puzzle.hint.all")],
    why: (s) => {
      const { l1, l2, speed } = readingsOf({ ...s, open: false });
      const [a, b] = [l1 ?? Number.NaN, l2 ?? Number.NaN];
      return t("rt.puzzle.why", { a: cm(a), b: cm(b), gap: cm(b - a), v: speed.toFixed(0) });
    },
    hides: { controls: ["fork"], graph: true },
  },
];
