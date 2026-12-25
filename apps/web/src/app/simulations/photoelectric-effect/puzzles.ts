/** The puzzles (ADR 0071): two to guess about, and a metal found by stopping its electrons. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/photoelectric-effect";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, workOf, type PhotoState } from "./model";

const VIOLET: PhotoState = { ...INITIAL, wavelength: 400, power: 3, volts: 1 };

export const PHOTO_PUZZLES: readonly Puzzle<PhotoState>[] = [
  {
    kind: "guess",
    id: "brighter",
    name: t("pe.puzzle.brighter"),
    ask: t("pe.puzzle.brighter.ask"),
    from: VIOLET,
    to: { ...VIOLET, power: 6 },
    options: [
      { id: "faster", label: t("pe.puzzle.brighter.faster") },
      { id: "more", label: t("pe.puzzle.brighter.more") },
      { id: "both", label: t("pe.puzzle.brighter.both") },
    ],
    right: "more",
    why: t("pe.puzzle.brighter.why"),
  },
  {
    kind: "guess",
    id: "zinc",
    name: t("pe.puzzle.zinc"),
    ask: t("pe.puzzle.zinc.ask"),
    from: VIOLET,
    to: { ...VIOLET, plate: "zinc" },
    options: [
      { id: "more", label: t("pe.puzzle.zinc.more") },
      { id: "fewer", label: t("pe.puzzle.zinc.fewer") },
      { id: "none", label: t("pe.puzzle.zinc.none") },
    ],
    right: "none",
    why: t("pe.puzzle.zinc.why"),
  },
  {
    kind: "hidden",
    id: "metal",
    name: t("pe.puzzle.metal"),
    ask: t("pe.puzzle.metal.ask"),
    secrets: [2.14, 2.52, 3.1, 3.66, 4.08, 4.5],
    start: (secret) => ({ ...INITIAL, plate: "unmarked", secret, wavelength: 200, power: 5 }),
    answer: workOf,
    label: t("pe.puzzle.metal.label"),
    unit: "eV",
    unitName: t("pe.unit.ev"),
    spec: { min: 0, max: 20, step: 0.01, decimals: 2, fine: 0.01, coarse: 0.1 },
    within: 0.12,
    hints: [
      t("pe.puzzle.metal.hint.stop"),
      t("pe.puzzle.metal.hint.left"),
      t("pe.puzzle.metal.hint.all"),
    ],
    why: (s) => t("pe.puzzle.metal.why", { w: workOf(s).toFixed(2) }),
    hides: { controls: ["plate", "collector"], graph: true },
  },
];
