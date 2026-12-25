/** The circuit's puzzles (ADR 0071): two to guess about, and a capacitor found by tuning. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ac-circuit";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, type AcState } from "./model";

const COIL: AcState = { ...INITIAL, parts: "coil" };
const TUNED: AcState = { ...INITIAL, hertz: 225 };

export const AC_PUZZLES: readonly Puzzle<AcState>[] = [
  {
    kind: "guess",
    id: "higher",
    name: t("ac.puzzle.higher"),
    ask: t("ac.puzzle.higher.ask"),
    from: COIL,
    to: { ...COIL, hertz: 300 },
    options: [
      { id: "more", label: t("ac.puzzle.higher.more") },
      { id: "same", label: t("ac.puzzle.higher.same") },
      { id: "less", label: t("ac.puzzle.higher.less") },
    ],
    right: "less",
    why: t("ac.puzzle.higher.why"),
  },
  {
    kind: "guess",
    id: "sharper",
    name: t("ac.puzzle.sharper"),
    ask: t("ac.puzzle.sharper.ask"),
    from: TUNED,
    to: { ...TUNED, ohms: 5 },
    options: [
      { id: "stays", label: t("ac.puzzle.sharper.stays") },
      { id: "moves", label: t("ac.puzzle.sharper.moves") },
      { id: "lower", label: t("ac.puzzle.sharper.lower") },
    ],
    right: "stays",
    why: t("ac.puzzle.sharper.why"),
  },
  {
    kind: "hidden",
    id: "unmarked",
    name: t("ac.puzzle.unmarked"),
    ask: t("ac.puzzle.unmarked.ask"),
    secrets: [7, 8, 12, 14, 16, 18, 21],
    start: (farads) => ({ ...INITIAL, ohms: 5, farads }),
    answer: (s) => s.farads,
    label: t("ac.puzzle.unmarked.label"),
    unit: "µF",
    unitName: t("ac.unit.uf"),
    spec: { min: 0, max: 1000, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
    within: 0.6,
    hints: [
      t("ac.puzzle.unmarked.hint.peak"),
      t("ac.puzzle.unmarked.hint.formula"),
      t("ac.puzzle.unmarked.hint.all"),
    ],
    why: (s) => t("ac.puzzle.unmarked.why", { c: s.farads }),
    hides: { controls: ["parts", "henries", "farads"], graph: true },
  },
];
