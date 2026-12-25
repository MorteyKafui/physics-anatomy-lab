/** The field's puzzles (ADR 0071): an unmarked charge, and two to guess about. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electric-field";

import type { Puzzle } from "../_screen/puzzle";
import { CASES, INITIAL, PLATES_INITIAL, type FieldState } from "./model";

const UNEQUAL: FieldState = { ...INITIAL, ...CASES.unequal };

export const FIELD_PUZZLES: readonly Puzzle<FieldState>[] = [
  {
    kind: "hidden",
    id: "unmarked",
    name: t("ef.puzzle.unmarked"),
    ask: t("ef.puzzle.unmarked.ask"),
    secrets: [2, 3, 4, 6, 7, 8, 9],
    start: (q) => ({
      ...INITIAL,
      balls: [{ x: 0, y: 0, q }, INITIAL.balls[1], INITIAL.balls[2]],
      probe: { x: 8, y: 0 },
    }),
    answer: (s) => s.balls[0].q,
    label: t("ef.puzzle.unmarked.label"),
    unit: "nC",
    unitName: t("ef.unit.nc"),
    spec: { min: 0, max: 100, step: 0.01, decimals: 2, fine: 0.1, coarse: 1 },
    within: 0.2,
    hints: [
      t("ef.puzzle.unmarked.hint.read"),
      t("ef.puzzle.unmarked.hint.formula"),
      t("ef.puzzle.unmarked.hint.all"),
    ],
    why: (s) => t("ef.puzzle.unmarked.why", { q: s.balls[0].q }),
    // How many lines and marks there are says how much charge.
    hides: { controls: ["look", "count", "q0"], layers: ["lines", "marks"], graph: true },
  },
  {
    kind: "guess",
    id: "nowhere",
    name: t("ef.puzzle.nowhere"),
    ask: t("ef.puzzle.nowhere.ask"),
    from: { ...UNEQUAL, probe: { x: 0, y: 10 } },
    // Four times the charge is as strong from twice as far, 8 cm and 4; real spheres shift it 2 mm.
    to: { ...UNEQUAL, probe: { x: 2.2, y: 0 } },
    options: [
      { id: "middle", label: t("ef.puzzle.nowhere.middle") },
      { id: "large", label: t("ef.puzzle.nowhere.large") },
      { id: "small", label: t("ef.puzzle.nowhere.small") },
    ],
    right: "small",
    why: t("ef.puzzle.nowhere.why"),
  },
  {
    kind: "guess",
    id: "closer",
    name: t("ef.puzzle.closer"),
    ask: t("ef.puzzle.closer.ask"),
    from: { ...PLATES_INITIAL, gap: 12 },
    to: { ...PLATES_INITIAL, gap: 6 },
    options: [
      { id: "half", label: t("ef.puzzle.closer.half") },
      { id: "same", label: t("ef.puzzle.closer.same") },
      { id: "twice", label: t("ef.puzzle.closer.twice") },
    ],
    right: "twice",
    why: t("ef.puzzle.closer.why"),
  },
];
