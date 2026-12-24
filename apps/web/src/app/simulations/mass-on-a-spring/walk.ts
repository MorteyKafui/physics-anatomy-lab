/** The load on a spring's walk: how heavy the spring itself is, with the load on the hanger. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import { springPeriod, springPeriodLight, springPeriodThird } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { springOf, type SpringState } from "./model";

export const SPRING_WALK: Walk<SpringState> = {
  lead: t("ms.walk.lead"),
  label: t("ms.walk.label"),
  unit: t("ms.unit.g"),
  unitName: t("ms.unit.gName"),
  spec: { min: 1, max: 200, step: 1, decimals: 0, fine: 1, coarse: 20 },
  start: 5,
  formulaLabel: t("ms.walk.formula"),
  fullLabel: t("ms.walk.full"),
  answer: { unit: t("ms.unit.s"), decimals: 3 },
  gap: { unit: t("ms.unit.s"), decimals: 3, scale: 1 },
  step: () => 0.01,
  stepWords: () => t("ms.walk.step"),
  stepsName: t("ms.walk.steps"),
  at: (s, x) => {
    // The model that breaks is the formula's: the strip has no part in it.
    const spring = { ...springOf({ ...s, brake: "none" }), springMass: x / 1000 };
    const formula = springPeriodLight(spring.load, spring.stiffness);
    const third = springPeriodThird(spring.load, spring.stiffness, spring.springMass);
    const exact = springPeriod({ ...spring, decay: Infinity });
    const full = springPeriod(spring);
    const ms = (v: number) => (Math.abs(v) * 1000).toFixed(Math.abs(v) < 1e-4 ? 3 : 1);
    return {
      formula,
      full,
      effects: [
        {
          id: "mass",
          name: t("ms.walk.mass"),
          size: third - formula,
          words: () => t("ms.walk.mass.words", { ms: ms(third - formula) }),
        },
        {
          id: "coils",
          name: t("ms.walk.coils"),
          size: exact - third,
          words: () => t("ms.walk.coils.words", { ms: ms(exact - third) }),
        },
        {
          id: "air",
          name: t("ms.walk.air"),
          size: full - exact,
          words: () => t("ms.walk.air.words", { ms: ms(full - exact) }),
        },
      ],
    };
  },
  prompt: { text: t("ms.walk.try"), why: (edge) => t("ms.walk.try.why", { edge }) },
};
