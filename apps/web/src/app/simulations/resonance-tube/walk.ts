/** The resonance tube's walk: how wide the tube is, with the fork and the air on the bench. */
import { tubeAt } from "@pa/apparatus/resonance-tube";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";
import {
  crossModeFrequency,
  resonanceLength,
  resonanceLengthWithWall,
  wallSlowing,
} from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { AIR, INITIAL, type TubeState } from "./model";

export const TUBE_WALK: Walk<TubeState> = {
  lead: t("rt.walk.lead"),
  label: t("rt.walk.label"),
  unit: t("rt.unit.cm"),
  unitName: t("rt.unit.cmName"),
  spec: { min: 0.5, max: 8, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  // The tube on the bench.
  start: tubeAt(INITIAL.temperature).radius * 200,
  formulaLabel: t("rt.walk.formula"),
  fullLabel: t("rt.walk.full"),
  answer: { unit: t("rt.unit.cm"), decimals: 2 },
  gap: { unit: t("sim.unit.mm"), decimals: 1, scale: 10 },
  step: () => AIR.step * 10,
  stepWords: () => t("rt.walk.step"),
  stepsName: t("rt.walk.steps"),
  at: (s, x) => {
    const tube = { ...tubeAt(s.temperature), radius: x / 200 };
    const formula = (resonanceLength(tube, s.fork, 1) ?? Number.NaN) * 100;
    const full = (resonanceLengthWithWall(tube, s.fork, 1) ?? Number.NaN) * 100;
    const cross = crossModeFrequency(tube) ?? Number.NaN;
    const moved = (full - formula) * 10;
    return {
      formula,
      full,
      effects: [
        {
          id: "wall",
          name: t("rt.walk.wall"),
          size: moved,
          words: () =>
            t("rt.walk.wall.words", {
              percent: ((wallSlowing(tube, s.fork) ?? Number.NaN) * 100).toFixed(2),
              mm: Math.abs(moved).toFixed(1),
            }),
        },
        {
          id: "cross",
          name: t("rt.walk.cross"),
          size: s.fork,
          limit: cross,
          words: () => t("rt.walk.cross.words", { khz: (cross / 1000).toFixed(1), f: s.fork }),
        },
      ],
    };
  },
  prompt: { text: t("rt.walk.try"), why: (x) => t("rt.walk.try.why", { x }) },
};
