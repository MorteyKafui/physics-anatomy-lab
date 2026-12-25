/** The bench's puzzles (ADR 0071): two circuits to guess about, and a resistor with no marks. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, readBoard, type BenchState } from "./model";

const laid = (own: string, open = false): BenchState => ({
  ...INITIAL,
  parts: readBoard(`h00c-h10c-h20c-h30c-v00l-v01${open ? "S" : "s"}-v40l-v41l-${own}`),
});
const TWO_METERS = "h02a-h12b-h22a-h32l";
const TWO_LAMPS = "h02l-h12b-h22b-h32l";

export const CIRCUIT_PUZZLES: readonly Puzzle<BenchState>[] = [
  {
    kind: "guess",
    id: "used",
    name: t("cb.puzzle.used"),
    ask: t("cb.puzzle.used.ask"),
    from: laid(TWO_METERS, true),
    to: laid(TWO_METERS),
    options: [
      { id: "before", label: t("cb.puzzle.used.before") },
      { id: "same", label: t("cb.puzzle.used.same") },
      { id: "after", label: t("cb.puzzle.used.after") },
    ],
    right: "same",
    why: t("cb.puzzle.used.why"),
  },
  {
    kind: "guess",
    id: "across",
    name: t("cb.puzzle.across"),
    ask: t("cb.puzzle.across.ask"),
    from: laid(TWO_LAMPS),
    to: laid(`${TWO_LAMPS}-v12l-h13l-v22l`),
    options: [
      { id: "none", label: t("cb.puzzle.across.none") },
      { id: "both", label: t("cb.puzzle.across.both") },
      { id: "one", label: t("cb.puzzle.across.one") },
    ],
    right: "one",
    why: t("cb.puzzle.across.why"),
  },
  {
    kind: "hidden",
    id: "unmarked",
    name: t("cb.puzzle.unmarked"),
    ask: t("cb.puzzle.unmarked.ask"),
    secrets: [27, 33, 39, 47, 56, 68, 82],
    start: (ohms) => ({
      ...laid(`h02l-h12r${ohms}-h22a-h32l`),
      secret: true,
    }),
    answer: (s) => s.parts.h12?.ohms ?? Number.NaN,
    label: t("cb.puzzle.unmarked.label"),
    unit: "Ω",
    unitName: t("cb.unit.ohms"),
    spec: { min: 0, max: 1000, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
    within: 2,
    hints: [
      t("cb.puzzle.unmarked.hint.meters"),
      t("cb.puzzle.unmarked.hint.across"),
      t("cb.puzzle.unmarked.hint.all"),
    ],
    why: (s) => t("cb.puzzle.unmarked.why", { r: s.parts.h12?.ohms ?? "" }),
    hides: { controls: ["ohms"], actions: ["undo", "clear"], graph: true },
  },
];
