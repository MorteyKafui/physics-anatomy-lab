/** The puzzles (ADR 0071): two to guess about, and ice weighed with a heater and a clock. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ice-to-steam";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, type IceState } from "./model";

export const ICE_PUZZLES: readonly Puzzle<IceState>[] = [
  {
    kind: "guess",
    id: "stronger",
    name: t("is.puzzle.stronger"),
    ask: t("is.puzzle.stronger.ask"),
    from: { ...INITIAL, power: 200 },
    to: { ...INITIAL, power: 400 },
    options: [
      { id: "hotter", label: t("is.puzzle.stronger.hotter") },
      { id: "shorter", label: t("is.puzzle.stronger.shorter") },
      { id: "none", label: t("is.puzzle.stronger.none") },
    ],
    right: "shorter",
    why: t("is.puzzle.stronger.why"),
    go: true,
  },
  {
    kind: "guess",
    id: "wrapped",
    name: t("is.puzzle.wrapped"),
    ask: t("is.puzzle.wrapped.ask"),
    from: { ...INITIAL, power: 100 },
    to: { ...INITIAL, power: 100, lagged: true },
    options: [
      { id: "hotter", label: t("is.puzzle.wrapped.hotter") },
      { id: "sooner", label: t("is.puzzle.wrapped.sooner") },
      { id: "later", label: t("is.puzzle.wrapped.later") },
    ],
    right: "sooner",
    why: t("is.puzzle.wrapped.why"),
    go: true,
  },
  {
    kind: "hidden",
    id: "ice",
    name: t("is.puzzle.ice"),
    ask: t("is.puzzle.ice.ask"),
    secrets: [75, 125, 150, 175, 225, 275],
    start: (mass) => ({ ...INITIAL, mass, start: -10, lagged: true }),
    answer: (s) => s.mass,
    label: t("is.puzzle.ice.label"),
    unit: "g",
    unitName: t("is.unit.g"),
    spec: { min: 0, max: 5000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    within: 12,
    hints: [
      t("is.puzzle.ice.hint.flat"),
      t("is.puzzle.ice.hint.heat"),
      t("is.puzzle.ice.hint.all"),
    ],
    why: (s) => t("is.puzzle.ice.why", { m: s.mass }),
    hides: { controls: ["mass", "beaker"], watch: true, graph: { but: "temperature" } },
  },
];
