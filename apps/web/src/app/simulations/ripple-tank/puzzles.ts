/**
 * The ripple tank's puzzles (ADR 0071): how fast the waves go, from their length and how often they come,
 * and two guesses, about a narrower gap and about shallower water.
 */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";

import type { Puzzle } from "../_screen/puzzle";
import { initialOf, waveOf, type RippleState } from "./model";

const speedOf = (s: RippleState) => Number((waveOf(s).speed * 100).toFixed(1));
/** The bar in clear water of a depth that is not told, mm, with the motor at so many hertz. */
const UNTOLD = (
  [
    [3, 8],
    [12, 5],
    [8, 5],
    [4, 10],
    [10, 8],
  ] as const
).map(([depth, frequency]): RippleState => ({
  ...initialOf("meet"),
  source: "bar",
  frequency,
  depth,
  side: 5,
  trap: true,
}));
const spread = initialOf("spread");
const bend = initialOf("bend");

export const RIPPLE_PUZZLES: readonly Puzzle<RippleState>[] = [
  {
    kind: "hidden",
    id: "speed",
    name: t("rk.puzzle.speed"),
    ask: t("rk.puzzle.speed.ask"),
    secrets: UNTOLD.map(speedOf),
    start: (speed) => UNTOLD.find((s) => speedOf(s) === speed)!,
    answer: speedOf,
    label: t("rk.puzzle.speed.label"),
    unit: t("rk.unit.speed"),
    unitName: t("rk.unit.speedName"),
    spec: { min: 1, max: 100, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 },
    // Five waves read with the rule on the tank to 2 mm.
    within: 0.5,
    hints: [
      t("rk.puzzle.speed.hint.measure"),
      t("rk.puzzle.speed.hint.one"),
      t("rk.puzzle.speed.hint.all"),
    ],
    why: (s) => {
      const cm = (waveOf(s).length * 100).toFixed(2);
      return t("rk.puzzle.speed.why", {
        f: s.frequency,
        cm,
        v: (s.frequency * Number(cm)).toFixed(1),
      });
    },
    hides: { controls: ["look", "source", "depth"], graph: { but: "across" } },
  },
  {
    kind: "guess",
    id: "narrower",
    name: t("rk.puzzle.narrower"),
    ask: t("rk.puzzle.narrower.ask"),
    from: { ...spread, width: 6 },
    to: { ...spread, width: 1 },
    options: [
      { id: "beam", label: t("rk.puzzle.narrower.beam") },
      { id: "same", label: t("rk.puzzle.narrower.same") },
      { id: "wide", label: t("rk.puzzle.narrower.wide") },
    ],
    right: "wide",
    why: t("rk.puzzle.narrower.why"),
  },
  {
    kind: "guess",
    id: "often",
    name: t("rk.puzzle.often"),
    ask: t("rk.puzzle.often.ask"),
    from: { ...bend, over: bend.depth, slant: 0 },
    to: { ...bend, over: 1.5, slant: 0 },
    options: [
      { id: "fewer", label: t("rk.puzzle.often.fewer") },
      { id: "same", label: t("rk.puzzle.often.same") },
      { id: "more", label: t("rk.puzzle.often.more") },
    ],
    right: "same",
    why: t("rk.puzzle.often.why"),
  },
];
