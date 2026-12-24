/** The gas's puzzles (ADR 0071): absolute zero from two readings, and what twice the degrees do. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, under, type GasState } from "./model";

/** Squeezed, so that the gauge moves well over its marks. */
const TIGHT = under({ ...INITIAL, volume: 25 }, "pressure");

export const GAS_PUZZLES: readonly Puzzle<GasState>[] = [
  {
    kind: "hidden",
    id: "zero",
    name: t("gs.puzzle.zero"),
    ask: t("gs.puzzle.zero.ask"),
    secrets: [-273],
    start: () => ({ ...TIGHT, unsaid: true }),
    answer: () => -273,
    label: t("gs.puzzle.zero.label"),
    unit: t("gs.unit.c"),
    unitName: t("gs.unit.cName"),
    spec: { min: -1000, max: 0, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // The gauge is read to a kilopascal, which the long way down to nothing makes ten times worse.
    within: 15,
    hints: [
      t("gs.puzzle.zero.hint.read"),
      t("gs.puzzle.zero.hint.slope"),
      t("gs.puzzle.zero.hint.all"),
    ],
    why: () => t("gs.puzzle.zero.why"),
    hides: { graph: true },
  },
  {
    kind: "guess",
    id: "twice",
    name: t("gs.puzzle.twice"),
    ask: t("gs.puzzle.twice.ask"),
    from: under(INITIAL, "pressure"),
    to: { ...under(INITIAL, "pressure"), celsius: 40 },
    options: [
      { id: "same", label: t("gs.puzzle.twice.same") },
      { id: "little", label: t("gs.puzzle.twice.little") },
      { id: "double", label: t("gs.puzzle.twice.double") },
    ],
    right: "little",
    why: t("gs.puzzle.twice.why"),
  },
];
