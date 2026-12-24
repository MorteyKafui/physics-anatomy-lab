/** The orbits' puzzles (ADR 0071): what a star weighs, and how long a higher satellite takes. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";

import type { Puzzle } from "../_screen/puzzle";
import { SATELLITES } from "./cases";
import { INITIAL, INITIAL_EARTH, readingsOf, STAR, type OrbitState } from "./model";

export const ORBIT_PUZZLES: readonly Puzzle<OrbitState>[] = [
  {
    kind: "hidden",
    id: "star",
    name: t("or.puzzle.star"),
    ask: t("or.puzzle.star.ask"),
    secrets: [0.7, 0.9, 1.3, 1.6, 1.8],
    start: (star) => ({ ...INITIAL, star, distance: 1.2, speed: 24, veiled: true }),
    answer: (s) => s.star,
    label: t("or.puzzle.star.label"),
    unit: t("or.unit.suns"),
    unitName: t("or.unit.suns"),
    spec: { ...STAR, min: 0.1, max: 10 },
    // The graph is read to about a hundredth of an AU and of a year.
    within: 0.1,
    hints: [
      t("or.puzzle.star.hint.year"),
      t("or.puzzle.star.hint.half"),
      t("or.puzzle.star.hint.all"),
    ],
    why: (s) => {
      // It may be left on its way out, with no year to work with: then a circle's is.
      const r = readingsOf(s);
      const at = r.turn === undefined ? readingsOf({ ...INITIAL, star: s.star }) : r;
      return t("or.puzzle.star.why", {
        a: at.halfWidth!.toFixed(3),
        T: at.turn!.toFixed(3),
        m: s.star.toFixed(1),
      });
    },
    hides: { controls: ["round", "star"], layers: ["arrows"], graph: "others", watch: true },
  },
  {
    kind: "guess",
    id: "higher",
    name: t("or.puzzle.higher"),
    ask: t("or.puzzle.higher.ask"),
    from: { ...INITIAL_EARTH, ...SATELLITES.station },
    to: { ...INITIAL_EARTH, ...SATELLITES.gps },
    options: [
      { id: "6", label: t("or.puzzle.higher.6") },
      { id: "12", label: t("or.puzzle.higher.12") },
      { id: "25", label: t("or.puzzle.higher.25") },
    ],
    right: "12",
    why: t("or.puzzle.higher.why"),
    go: true,
  },
];
