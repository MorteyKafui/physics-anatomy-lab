/** The puzzles (ADR 0071): two to guess about, and a gun's volts found by balancing the pushes. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electron-beam";

import type { Puzzle } from "../_screen/puzzle";
import type { BeamState } from "./model";

const COILS: BeamState = { gun: 2, plates: 0, current: 0.15 };
const BOTH: BeamState = { gun: 2, plates: 0.6, current: 0 };

export const BEAM_PUZZLES: readonly Puzzle<BeamState>[] = [
  {
    kind: "guess",
    id: "faster",
    name: t("eb.puzzle.faster"),
    ask: t("eb.puzzle.faster.ask"),
    from: BOTH,
    to: { ...BOTH, gun: 4 },
    options: [
      { id: "more", label: t("eb.puzzle.faster.more") },
      { id: "same", label: t("eb.puzzle.faster.same") },
      { id: "less", label: t("eb.puzzle.faster.less") },
    ],
    right: "less",
    why: t("eb.puzzle.faster.why"),
  },
  {
    kind: "guess",
    id: "speed",
    name: t("eb.puzzle.speed"),
    ask: t("eb.puzzle.speed.ask"),
    from: { ...COILS, current: 0 },
    to: COILS,
    options: [
      { id: "faster", label: t("eb.puzzle.speed.faster") },
      { id: "same", label: t("eb.puzzle.speed.same") },
      { id: "slower", label: t("eb.puzzle.speed.slower") },
    ],
    right: "same",
    why: t("eb.puzzle.speed.why"),
  },
  {
    kind: "hidden",
    id: "gun",
    name: t("eb.puzzle.gun"),
    ask: t("eb.puzzle.gun.ask"),
    secrets: [1.4, 1.8, 2.3, 2.7, 3.2, 3.8],
    start: (gun) => ({ gun, plates: 0, current: 0.2 }),
    answer: (s) => s.gun,
    label: t("eb.puzzle.gun.label"),
    unit: "kV",
    unitName: t("eb.unit.kv"),
    spec: { min: 0, max: 100, step: 0.01, decimals: 2, fine: 0.01, coarse: 0.1 },
    within: 0.25,
    hints: [
      t("eb.puzzle.gun.hint.balance"),
      t("eb.puzzle.gun.hint.speed"),
      t("eb.puzzle.gun.hint.all"),
    ],
    why: (s) => t("eb.puzzle.gun.why", { v: s.gun.toFixed(1) }),
    hides: { controls: ["gun"], watch: true, graph: true },
  },
];
