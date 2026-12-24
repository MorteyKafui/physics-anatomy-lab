/** The lamps' puzzles (ADR 0071): two to guess before the switch is closed, and a worn battery. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, type LampsState } from "./model";

const MIXED: LampsState = { ...INITIAL, lamps: 3, join: "then" };

export const LAMP_PUZZLES: readonly Puzzle<LampsState>[] = [
  {
    kind: "guess",
    id: "brightest",
    name: t("lp.puzzle.brightest"),
    ask: t("lp.puzzle.brightest.ask"),
    from: { ...MIXED, open: true },
    to: MIXED,
    options: [
      { id: "first", label: t("lp.puzzle.brightest.first") },
      { id: "same", label: t("lp.puzzle.brightest.same") },
      { id: "pair", label: t("lp.puzzle.brightest.pair") },
    ],
    right: "first",
    why: t("lp.puzzle.brightest.why"),
  },
  {
    kind: "guess",
    id: "without",
    name: t("lp.puzzle.without"),
    ask: t("lp.puzzle.without.ask"),
    from: MIXED,
    to: { ...MIXED, out: [2] },
    options: [
      { id: "out", label: t("lp.puzzle.without.out") },
      { id: "dimmer", label: t("lp.puzzle.without.dimmer") },
      { id: "brighter", label: t("lp.puzzle.without.brighter") },
    ],
    right: "brighter",
    why: t("lp.puzzle.without.why"),
  },
  {
    kind: "hidden",
    id: "worn",
    name: t("lp.puzzle.worn"),
    ask: t("lp.puzzle.worn.ask"),
    // Of the whole battery, Ω: four cells of a quarter of it each.
    secrets: [6, 8, 10, 12, 14, 16, 18, 20],
    start: (ohms) => ({ ...INITIAL, inside: ohms / INITIAL.cells, probe: "battery" }),
    answer: (s) => s.cells * s.inside,
    label: t("lp.puzzle.worn.label"),
    unit: t("lp.unit.ohm"),
    unitName: t("lp.unit.ohmName"),
    spec: { min: 0, max: 200, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
    within: 1,
    hints: [
      t("lp.puzzle.worn.hint.open"),
      t("lp.puzzle.worn.hint.closed"),
      t("lp.puzzle.worn.hint.all"),
    ],
    why: (s) => t("lp.puzzle.worn.why", { r: (s.cells * s.inside).toFixed(1) }),
    hides: { controls: ["cells", "inside"] },
  },
];
