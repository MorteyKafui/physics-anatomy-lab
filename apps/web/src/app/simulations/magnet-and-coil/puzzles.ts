/** The coil's puzzles (ADR 0071): two to guess about, and a coil's turns found by turning it. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/magnet-and-coil";

import type { Puzzle } from "../_screen/puzzle";
import { AREA, INITIAL, TURN_INITIAL, type CoilState } from "./model";

export const COIL_PUZZLES: readonly Puzzle<CoilState>[] = [
  {
    kind: "guess",
    id: "faster",
    name: t("mc.puzzle.faster"),
    ask: t("mc.puzzle.faster.ask"),
    from: INITIAL,
    to: { ...INITIAL, speed: 1 },
    options: [
      { id: "taller", label: t("mc.puzzle.faster.taller") },
      { id: "shorter", label: t("mc.puzzle.faster.shorter") },
      { id: "longer", label: t("mc.puzzle.faster.longer") },
    ],
    right: "shorter",
    why: t("mc.puzzle.faster.why"),
    go: true,
  },
  {
    kind: "guess",
    id: "open",
    name: t("mc.puzzle.open"),
    ask: t("mc.puzzle.open.ask"),
    from: INITIAL,
    to: { ...INITIAL, open: true },
    options: [
      { id: "both", label: t("mc.puzzle.open.both") },
      { id: "emf", label: t("mc.puzzle.open.emf") },
      { id: "none", label: t("mc.puzzle.open.none") },
    ],
    right: "emf",
    why: t("mc.puzzle.open.why"),
    go: true,
  },
  {
    kind: "hidden",
    id: "turns",
    name: t("mc.puzzle.turns"),
    ask: t("mc.puzzle.turns.ask"),
    secrets: [80, 110, 140, 170, 190, 220, 260, 290],
    start: (loops) => ({ ...TURN_INITIAL, loops, rate: 2 }),
    answer: (s) => s.loops,
    label: t("mc.puzzle.turns.label"),
    unit: t("mc.unit.turns"),
    unitName: t("mc.unit.turns"),
    spec: { min: 0, max: 10_000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    within: 4,
    hints: [
      t("mc.puzzle.turns.hint.top"),
      t("mc.puzzle.turns.hint.formula"),
      t("mc.puzzle.turns.hint.all", { a: AREA.toFixed(4) }),
    ],
    why: (s) => t("mc.puzzle.turns.why", { n: s.loops }),
    // The highest e.m.f. is there to be read, large at the top of the panel and on the meter.
    hides: { controls: ["look", "loops"] },
  },
];
