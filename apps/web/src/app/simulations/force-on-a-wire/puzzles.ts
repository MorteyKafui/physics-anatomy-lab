/** The wire's puzzles (ADR 0071): two to guess about, and a current found by weighing. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/force-on-a-wire";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, type WireState } from "./model";

/** Short enough to stay where the field is even as it turns: a long wire's ends come near the poles. */
const SHORT: WireState = { ...INITIAL, wire: 1.5, current: 8 };

export const WIRE_PUZZLES: readonly Puzzle<WireState>[] = [
  {
    kind: "guess",
    id: "both",
    name: t("fw.puzzle.both"),
    ask: t("fw.puzzle.both.ask"),
    from: INITIAL,
    to: { ...INITIAL, current: -INITIAL.current, swapped: true },
    options: [
      { id: "down", label: t("fw.puzzle.both.down") },
      { id: "none", label: t("fw.puzzle.both.none") },
      { id: "same", label: t("fw.puzzle.both.same") },
    ],
    right: "same",
    why: t("fw.puzzle.both.why"),
  },
  {
    kind: "guess",
    id: "turn",
    name: t("fw.puzzle.turn"),
    ask: t("fw.puzzle.turn.ask"),
    from: SHORT,
    to: { ...SHORT, angle: 30 },
    options: [
      { id: "third", label: t("fw.puzzle.turn.third") },
      { id: "half", label: t("fw.puzzle.turn.half") },
      { id: "same", label: t("fw.puzzle.turn.same") },
    ],
    right: "half",
    why: t("fw.puzzle.turn.why"),
  },
  {
    kind: "hidden",
    id: "weigh",
    name: t("fw.puzzle.weigh"),
    ask: t("fw.puzzle.weigh.ask"),
    secrets: [2.5, 3, 5, 5.5, 6, 7, 8, 9],
    start: (current) => ({ ...INITIAL, current }),
    answer: (s) => s.current,
    label: t("fw.puzzle.weigh.label"),
    unit: "A",
    unitName: t("fw.unit.a"),
    spec: { min: 0, max: 100, step: 0.01, decimals: 2, fine: 0.1, coarse: 1 },
    within: 0.25,
    hints: [
      t("fw.puzzle.weigh.hint.force"),
      t("fw.puzzle.weigh.hint.field"),
      t("fw.puzzle.weigh.hint.all"),
    ],
    why: (s) => t("fw.puzzle.weigh.why", { i: s.current }),
    hides: { controls: ["current"], graph: true },
  },
];
