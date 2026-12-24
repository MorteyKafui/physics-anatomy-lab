/** The flask's puzzles (ADR 0071): how much water a cloth hides, and what more water does to its note. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";

import type { Puzzle } from "../_screen/puzzle";
import { FLASK, INITIAL, readingsOf, WATER, type FlaskState } from "./model";

/** The empty flask, and the note it opens with: what a visitor can work from. */
const known = readingsOf(INITIAL);
const KNOWN = {
  all: (FLASK.bulbVolume * 1e6).toFixed(0),
  t: INITIAL.temperature,
  f: known.f0.toFixed(0),
  V: (known.air * 1e6).toFixed(0),
};

export const FLASK_PUZZLES: readonly Puzzle<FlaskState>[] = [
  {
    kind: "hidden",
    id: "water",
    name: t("hz.puzzle.water"),
    ask: t("hz.puzzle.water.ask", KNOWN),
    secrets: [60, 135, 210, 285, 340],
    start: (water) => ({ ...INITIAL, water, frequency: 120, covered: true }),
    answer: (s) => s.water,
    label: t("hz.water"),
    unit: t("hz.unit.cm3"),
    unitName: t("hz.unit.cm3Name"),
    spec: { ...WATER, max: 1000, step: 1, fine: 1 },
    // It sings over a few hertz, which is a few cubic centimetres of air either way.
    within: 20,
    hints: [
      t("hz.puzzle.water.hint.sing"),
      t("hz.puzzle.water.hint.quarter", KNOWN),
      t("hz.puzzle.water.hint.all", KNOWN),
    ],
    why: (s) => {
      const r = readingsOf(s);
      return t("hz.puzzle.water.why", {
        f: r.f0.toFixed(0),
        V: (r.air * 1e6).toFixed(0),
        all: KNOWN.all,
        w: s.water,
      });
    },
    hides: { controls: ["water"], actions: ["tune"], layers: ["spring"], graph: true },
  },
  {
    kind: "guess",
    id: "pour",
    name: t("hz.puzzle.pour"),
    ask: t("hz.puzzle.pour.ask"),
    from: { ...INITIAL, water: 100 },
    to: { ...INITIAL, water: 400 },
    options: [
      { id: "up", label: t("hz.puzzle.pour.up") },
      { id: "same", label: t("hz.puzzle.pour.same") },
      { id: "down", label: t("hz.puzzle.pour.down") },
    ],
    right: "up",
    why: t("hz.puzzle.pour.why"),
  },
];
