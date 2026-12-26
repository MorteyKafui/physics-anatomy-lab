/** The puzzles (ADR 0071): two to guess about, and a grating measured by the light of hydrogen. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/light-from-hydrogen";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, type HydrogenState } from "./model";

const RED: HydrogenState = { ...INITIAL, from: 3, to: 2 };

export const HYDROGEN_PUZZLES: readonly Puzzle<HydrogenState>[] = [
  {
    kind: "guess",
    id: "deeper",
    name: t("lh.puzzle.deeper"),
    ask: t("lh.puzzle.deeper.ask"),
    from: RED,
    to: { ...RED, from: 2, to: 1 },
    options: [
      { id: "longer", label: t("lh.puzzle.deeper.longer") },
      { id: "same", label: t("lh.puzzle.deeper.same") },
      { id: "shorter", label: t("lh.puzzle.deeper.shorter") },
    ],
    right: "shorter",
    why: t("lh.puzzle.deeper.why"),
  },
  {
    kind: "guess",
    id: "coarser",
    name: t("lh.puzzle.coarser"),
    ask: t("lh.puzzle.coarser.ask"),
    from: { ...RED, angle: 23.2 },
    to: { ...RED, angle: 23.2, lines: 300 },
    options: [
      { id: "wider", label: t("lh.puzzle.coarser.wider") },
      { id: "same", label: t("lh.puzzle.coarser.same") },
      { id: "closer", label: t("lh.puzzle.coarser.closer") },
    ],
    right: "closer",
    why: t("lh.puzzle.coarser.why"),
  },
  {
    kind: "hidden",
    id: "grating",
    name: t("lh.puzzle.grating"),
    ask: t("lh.puzzle.grating.ask"),
    secrets: [250, 350, 450, 550, 700, 800],
    start: (lines) => ({ ...RED, lines, angle: 2 }),
    answer: (s) => s.lines,
    label: t("lh.puzzle.grating.label"),
    unit: "/mm",
    unitName: t("lh.unit.permm"),
    spec: { min: 0, max: 10_000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    within: 6,
    hints: [
      t("lh.puzzle.grating.hint.find"),
      t("lh.puzzle.grating.hint.space"),
      t("lh.puzzle.grating.hint.all"),
    ],
    why: (s) => t("lh.puzzle.grating.why", { n: s.lines }),
    hides: { controls: ["grating"], actions: ["next"], graph: true },
  },
];
