/** The lenses' puzzles (ADR 0071): an unmarked lens, and what a picture does as the slide comes nearer. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";

import type { Puzzle } from "../_screen/puzzle";
import { focused, INITIAL, readingsOf, type LensState } from "./model";

/** Where the slide starts: far enough for every unmarked lens to put its picture on the bench. */
const AWAY = 30;
const at = (object: number, focalLength: number): LensState => ({
  ...INITIAL,
  object,
  focalLength,
  screen: 10,
});
const sharp = (s: LensState): LensState => ({ ...s, screen: focused(s)! });

export const LENS_PUZZLES: readonly Puzzle<LensState>[] = [
  {
    kind: "hidden",
    id: "unmarked",
    name: t("le.puzzle.unmarked"),
    ask: t("le.puzzle.unmarked.ask"),
    // None of them is a lens from the box.
    secrets: [9, 11, 12, 13, 14, 16, 17, 18],
    start: (f) => at(AWAY, f),
    answer: (s) => s.focalLength,
    label: t("le.focal"),
    unit: t("le.unit.cm"),
    unitName: t("le.unit.cmName"),
    spec: { min: 1, max: 60, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
    within: 0.5,
    hints: [
      t("le.puzzle.unmarked.hint.sharp"),
      t("le.puzzle.unmarked.hint.read"),
      t("le.puzzle.unmarked.hint.all"),
    ],
    why: (s) => {
      // Worked from where the slide stands, or from the start where that gives no picture.
      const now = (readingsOf(s).image ?? -1) > 0 ? s : at(AWAY, s.focalLength);
      return t("le.puzzle.unmarked.why", {
        u: now.object.toFixed(1),
        v: readingsOf(now).image!.toFixed(1),
        f: s.focalLength.toFixed(1),
      });
    },
    hides: {
      controls: ["shape", "focal", "opening"],
      actions: ["focus"],
      layers: ["rays", "drawn", "beam"],
      graph: true,
    },
  },
  {
    kind: "guess",
    id: "nearer",
    name: t("le.puzzle.nearer"),
    ask: t("le.puzzle.nearer.ask"),
    from: sharp(at(30, 15)),
    to: sharp(at(22, 15)),
    options: [
      { id: "shrinks", label: t("le.puzzle.nearer.shrinks") },
      { id: "same", label: t("le.puzzle.nearer.same") },
      { id: "grows", label: t("le.puzzle.nearer.grows") },
    ],
    right: "grows",
    why: t("le.puzzle.nearer.why"),
  },
];
