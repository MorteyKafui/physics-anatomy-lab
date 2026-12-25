/** The puzzles (ADR 0071): two to guess about, and Archimedes' own: what is this block made of? */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/floating-and-sinking";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, solidOf, type FloatState } from "./model";

const UNDER: FloatState = { ...INITIAL, down: 5 };

export const FLOAT_PUZZLES: readonly Puzzle<FloatState>[] = [
  {
    kind: "guess",
    id: "deeper",
    name: t("fl.puzzle.deeper"),
    ask: t("fl.puzzle.deeper.ask"),
    from: UNDER,
    to: { ...UNDER, down: 10 },
    options: [
      { id: "less", label: t("fl.puzzle.deeper.less") },
      { id: "same", label: t("fl.puzzle.deeper.same") },
      { id: "more", label: t("fl.puzzle.deeper.more") },
    ],
    right: "same",
    why: t("fl.puzzle.deeper.why"),
  },
  {
    kind: "guess",
    id: "heavier",
    name: t("fl.puzzle.heavier"),
    ask: t("fl.puzzle.heavier.ask"),
    from: UNDER,
    to: { ...UNDER, material: "iron" },
    options: [
      { id: "more", label: t("fl.puzzle.heavier.more") },
      { id: "same", label: t("fl.puzzle.heavier.same") },
      { id: "less", label: t("fl.puzzle.heavier.less") },
    ],
    right: "same",
    why: t("fl.puzzle.heavier.why"),
  },
  {
    kind: "hidden",
    id: "metal",
    name: t("fl.puzzle.metal"),
    ask: t("fl.puzzle.metal.ask"),
    // Titanium, zinc, tin, brass, copper, silver and lead.
    secrets: [4.51, 7.13, 7.29, 8.5, 8.96, 10.49, 11.34],
    start: (secret) => ({ ...INITIAL, material: "unmarked", height: 2, secret }),
    answer: solidOf,
    label: t("fl.puzzle.metal.label"),
    unit: "g/cm³",
    unitName: t("fl.unit.density"),
    spec: { min: 0, max: 100, step: 0.01, decimals: 2, fine: 0.1, coarse: 1 },
    within: 0.15,
    hints: [
      t("fl.puzzle.metal.hint.air"),
      t("fl.puzzle.metal.hint.under"),
      t("fl.puzzle.metal.hint.all"),
    ],
    why: (s) => t("fl.puzzle.metal.why", { d: solidOf(s).toFixed(2) }),
    hides: { controls: ["material", "hollow", "liquid"] },
  },
];
