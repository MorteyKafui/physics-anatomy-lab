/** The trolley's walk: how much of it is wheel. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import { trolleyAcceleration, trolleyStays } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { rampOf, trolleyOf, type TrolleyState } from "./model";

export const TROLLEY_WALK: Walk<TrolleyState> = {
  lead: t("tr.walk.lead"),
  label: t("tr.walk.label"),
  unit: "%",
  unitName: t("tr.walk.unitName"),
  spec: { min: 0, max: 60, step: 1, decimals: 0, fine: 1, coarse: 10 },
  start: 1,
  formulaLabel: t("tr.walk.formula"),
  fullLabel: t("tr.walk.full"),
  answer: { unit: t("tr.unit.a"), decimals: 2 },
  gap: { unit: t("tr.unit.a"), decimals: 2, scale: 1 },
  step: () => 0.05,
  stepWords: () => t("tr.walk.step"),
  stepsName: t("tr.walk.steps"),
  at: (s, percent) => {
    const ramp = rampOf(s);
    const own = trolleyOf(s);
    const trolley = { ...own, wheels: (own.mass * percent) / 100 };
    const formula = ramp.g * Math.sin(ramp.slope);
    // First the wheels alone, with nothing rubbing; then what rubs as well.
    const turning = trolleyAcceleration({ ...trolley, rubbing: 0, holding: 0 }, ramp);
    const full = trolleyStays(trolley, ramp) ? 0 : trolleyAcceleration(trolley, ramp);
    return {
      formula,
      full,
      effects: [
        {
          id: "wheels",
          name: t("tr.walk.wheels"),
          size: turning - formula,
          words: () => t("tr.walk.wheels.words", { by: (formula - turning).toFixed(3) }),
        },
        {
          id: "rubbing",
          name: t("tr.walk.rubbing"),
          size: full - turning,
          words: () => t("tr.walk.rubbing.words", { by: (turning - full).toFixed(3) }),
        },
      ],
    };
  },
  prompt: {
    text: t("tr.walk.try"),
    why: (edge) => t("tr.walk.try.why", { edge }),
  },
};
