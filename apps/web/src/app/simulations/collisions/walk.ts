/** The air track's walk: how far it is from level. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";

import type { Walk } from "../_screen/walk";
import { DRAG, runOn, together, type CollisionState } from "./model";

/** The momentum of the two together just after they meet, or, if they never do, at the end. */
function later(s: CollisionState, tilt: number, drag: number) {
  const run = runOn(s, tilt, drag);
  return together(s, run.meets === undefined ? run.at(run.ends).v : run.after).momentum;
}

export const COLLISION_WALK: Walk<CollisionState> = {
  lead: t("co.walk.lead"),
  label: t("co.walk.label"),
  unit: "mm",
  unitName: t("co.walk.unitName"),
  spec: { min: 0, max: 10, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 0,
  formulaLabel: t("co.walk.formula"),
  fullLabel: t("co.walk.full"),
  answer: { unit: t("co.unit.p"), decimals: 3 },
  gap: { unit: t("co.unit.p"), decimals: 3, scale: 1 },
  step: () => 0.005,
  stepWords: () => t("co.walk.step"),
  stepsName: t("co.walk.steps"),
  at: (s, mm) => {
    const formula = together(s, [s.leftSpeed, s.rightSpeed]).momentum;
    // First the slope alone; then the air's drag as well.
    const sloping = later(s, mm / 1000, 0);
    const full = later(s, mm / 1000, DRAG);
    return {
      formula,
      full,
      effects: [
        {
          id: "slope",
          name: t("co.walk.slope"),
          size: sloping - formula,
          words: () => t("co.walk.slope.words", { by: (sloping - formula).toFixed(3) }),
        },
        {
          id: "drag",
          name: t("co.walk.drag"),
          size: full - sloping,
          words: () => t("co.walk.drag.words", { by: Math.abs(full - sloping).toFixed(3) }),
        },
      ],
    };
  },
  prompt: {
    text: t("co.walk.try"),
    why: (edge) => t("co.walk.try.why", { edge }),
  },
};
