/** The wire's puzzles (ADR 0071): what hangs in the can, and what a pluck near the end sounds like. */
import { SONOMETER_SETUP } from "@pa/apparatus/sonometer";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, LOAD, muOf, readingsOf, type StringState } from "./model";

export const STRING_PUZZLES: readonly Puzzle<StringState>[] = [
  {
    kind: "hidden",
    id: "load",
    name: t("vs.puzzle.load"),
    ask: t("vs.puzzle.load.ask"),
    secrets: [1.3, 1.8, 2.7, 3.4, 4.2],
    start: (load) => ({ ...INITIAL, load, can: true }),
    answer: (s) => s.load,
    label: t("vs.load"),
    unit: t("vs.unit.kg"),
    unitName: t("vs.unit.kgName"),
    spec: { ...LOAD, min: 0.1, max: 20 },
    // The rider jumps over a millimetre or two of bridge.
    within: 0.1,
    hints: [
      t("vs.puzzle.load.hint.rider"),
      t("vs.puzzle.load.hint.speed"),
      t("vs.puzzle.load.hint.all"),
    ],
    why: (s) => {
      const r = readingsOf(s);
      return t("vs.puzzle.load.why", {
        l: s.length.toFixed(1),
        f: r.f1.toFixed(0),
        v: r.speed.toFixed(0),
        T: r.tension.toFixed(1),
        m: s.load.toFixed(1),
        mu: (muOf(s.wire) * 1000).toFixed(3),
        g: SONOMETER_SETUP.g.toFixed(2),
      });
    },
    hides: { controls: ["shaker", "load"], graph: true, watch: true },
  },
  {
    kind: "guess",
    id: "end",
    name: t("vs.puzzle.end"),
    ask: t("vs.puzzle.end.ask"),
    from: { ...INITIAL, pluck: 50 },
    to: { ...INITIAL, pluck: 10 },
    options: [
      { id: "higher", label: t("vs.puzzle.end.higher") },
      { id: "brighter", label: t("vs.puzzle.end.brighter") },
      { id: "same", label: t("vs.puzzle.end.same") },
    ],
    right: "brighter",
    why: t("vs.puzzle.end.why"),
  },
];
