/** The rule's puzzles (ADR 0071): which way it goes when it is let go, and what a load weighs. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/metre-rule";

import type { Puzzle } from "../_screen/puzzle";
import { distanceOf, INITIAL, type RuleState } from "./model";

/** The rule on its props with these loads: say what it does, then see it let go. */
function letGo(
  id: "far" | "three" | "own",
  right: "left" | "level" | "right",
  bench: Partial<RuleState>,
): Puzzle<RuleState> {
  const from: RuleState = { ...INITIAL, ...bench, held: true };
  return {
    kind: "guess",
    id,
    name: t(`ru.puzzle.${id}` as MessageKey),
    ask: t(`ru.puzzle.${id}.ask` as MessageKey),
    from,
    to: { ...from, held: false },
    options: (["left", "level", "right"] as const).map((o) => ({
      id: o,
      label: t(`ru.puzzle.${o}` as MessageKey),
    })),
    right,
    why: t(`ru.puzzle.${id}.why` as MessageKey),
  };
}

export const RULE_PUZZLES: readonly Puzzle<RuleState>[] = [
  letGo("far", "right", { orange: { grams: 200, at: 40 }, blue: { grams: 60, at: 90 } }),
  letGo("three", "level", {
    orange: { grams: 120, at: 20 },
    blue: { grams: 60, at: 70 },
    green: { grams: 60, at: 90 },
  }),
  letGo("own", "right", {
    pivot: 30,
    orange: { grams: 100, at: 10 },
    blue: { grams: 20, at: 50 },
  }),
  {
    kind: "hidden",
    id: "load",
    name: t("ru.puzzle.load"),
    ask: t("ru.puzzle.load.ask"),
    // None of them is a whole number of slabs.
    secrets: [65, 85, 115, 135, 145],
    start: (grams) => ({ ...INITIAL, blue: { grams, at: 85 }, unmarked: true }),
    answer: (s) => s.blue.grams,
    label: t("ru.puzzle.load.label"),
    unit: t("ru.unit.g"),
    unitName: t("ru.unit.gName"),
    spec: { min: 1, max: 1000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // The rule comes level over about a millimetre of the load's place.
    within: 3,
    hints: [
      t("ru.puzzle.load.hint.balance"),
      t("ru.puzzle.load.hint.middle"),
      t("ru.puzzle.load.hint.all"),
    ],
    why: (s) => {
      // Where the blue load is, or 20 cm out if it was left on the knife edge.
      const d = distanceOf(s, s.blue) || 20;
      return t("ru.puzzle.load.why", {
        d1: ((s.blue.grams * d) / 100).toFixed(1),
        d2: d.toFixed(1),
        g: s.blue.grams,
      });
    },
    hides: {
      controls: ["blue-mass"],
      layers: ["moments", "weights"],
      graph: true,
      watch: true,
    },
  },
];
