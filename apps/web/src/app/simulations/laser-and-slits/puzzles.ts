/** The laser's puzzles (ADR 0071): what colour it is, and what narrower slits do. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, readingsOf, WAVELENGTH, type SlitsState } from "./model";

export const SLITS_PUZZLES: readonly Puzzle<SlitsState>[] = [
  {
    kind: "hidden",
    id: "colour",
    name: t("ls.puzzle.colour"),
    ask: t("ls.puzzle.colour.ask"),
    secrets: [430, 480, 560, 590, 620, 680],
    start: (wavelength) => ({ ...INITIAL, wavelength, distance: 80, veiled: true }),
    answer: (s) => s.wavelength,
    label: t("ls.wavelength"),
    unit: t("ls.unit.nm"),
    unitName: t("ls.unit.nmName"),
    spec: { ...WAVELENGTH, min: 100, max: 2000 },
    // A few stripes measured together, each end to a tenth of a millimetre.
    within: 12,
    hints: [
      t("ls.puzzle.colour.hint.stripe"),
      t("ls.puzzle.colour.hint.many"),
      t("ls.puzzle.colour.hint.all"),
    ],
    why: (s) => {
      // Two slits, however many were left open.
      const now = { ...s, count: 2 };
      return t("ls.puzzle.colour.why", {
        mm: readingsOf(now).fringe!.toFixed(2),
        d: s.spacing.toFixed(2),
        D: s.distance * 10,
        nm: s.wavelength,
      });
    },
    hides: {
      controls: ["slide", "wavelength"],
      layers: ["waves", "paths"],
      graph: { but: "brightness" },
    },
  },
  {
    kind: "guess",
    id: "narrower",
    name: t("ls.puzzle.narrower"),
    ask: t("ls.puzzle.narrower.ask"),
    from: { ...INITIAL, width: 0.06 },
    to: { ...INITIAL, width: 0.02 },
    options: [
      { id: "apart", label: t("ls.puzzle.narrower.apart") },
      { id: "stay", label: t("ls.puzzle.narrower.stay") },
      { id: "closer", label: t("ls.puzzle.narrower.closer") },
    ],
    right: "stay",
    why: t("ls.puzzle.narrower.why"),
  },
];
