/** The puzzles (ADR 0071): two to guess about, and a source named by its half-life. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/radioactive-decay";

import type { Puzzle } from "../_screen/puzzle";
import { halfOf, INITIAL, type DecayState } from "./model";

export const DECAY_PUZZLES: readonly Puzzle<DecayState>[] = [
  {
    kind: "guess",
    id: "twice",
    name: t("rd.puzzle.twice"),
    ask: t("rd.puzzle.twice.ask"),
    from: { ...INITIAL, nuclei: 2000 },
    to: { ...INITIAL, nuclei: 20_000 },
    options: [
      { id: "longer", label: t("rd.puzzle.twice.longer") },
      { id: "same", label: t("rd.puzzle.twice.same") },
      { id: "shorter", label: t("rd.puzzle.twice.shorter") },
    ],
    right: "same",
    why: t("rd.puzzle.twice.why"),
    go: true,
  },
  {
    kind: "guess",
    id: "two",
    name: t("rd.puzzle.two"),
    ask: t("rd.puzzle.two.ask"),
    from: INITIAL,
    to: { ...INITIAL, source: "radon" },
    options: [
      { id: "none", label: t("rd.puzzle.two.none") },
      { id: "quarter", label: t("rd.puzzle.two.quarter") },
      { id: "third", label: t("rd.puzzle.two.third") },
    ],
    right: "quarter",
    why: t("rd.puzzle.two.why"),
    go: true,
  },
  {
    kind: "hidden",
    id: "source",
    name: t("rd.puzzle.source"),
    ask: t("rd.puzzle.source.ask"),
    secrets: [48, 62, 84, 101, 118, 140],
    start: (secret) => ({
      ...INITIAL,
      source: "unmarked",
      secret,
      nuclei: 2_000_000,
      distance: 10,
    }),
    answer: halfOf,
    label: t("rd.puzzle.source.label"),
    unit: "s",
    unitName: t("rd.unit.s"),
    spec: { min: 0, max: 5000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    within: 8,
    hints: [
      t("rd.puzzle.source.hint.curve"),
      t("rd.puzzle.source.hint.half"),
      t("rd.puzzle.source.hint.all"),
    ],
    why: (s) => t("rd.puzzle.source.why", { h: halfOf(s) }),
    hides: { controls: ["source", "nuclei"], watch: true, graph: { but: "rate" } },
  },
];
