/** The orbit's walk: how heavy the planet is, on a circle where it starts. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import { JUPITER_IN_SUNS, keplerPeriod, orbitAdvance, SUN_GM } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { METRES, type OrbitState } from "./model";

const DAY = 86400;

export const ORBIT_WALK: Walk<OrbitState> = {
  lead: t("or.walk.lead"),
  label: t("or.walk.label"),
  unit: t("or.walk.unit"),
  unitName: t("or.walk.unitName"),
  spec: { min: 0.5, max: 100, step: 0.5, decimals: 1, fine: 0.5, coarse: 10 },
  start: 1,
  formulaLabel: t("or.walk.formula"),
  fullLabel: t("or.walk.full"),
  answer: { unit: t("or.unit.days"), decimals: 1 },
  gap: { unit: t("or.unit.days"), decimals: 2, scale: 1 },
  step: () => 1,
  stepWords: () => t("or.walk.step"),
  stepsName: t("or.walk.steps"),
  at: (s, x) => {
    const a = s.distance * METRES;
    const star = SUN_GM * s.star;
    const both = star + SUN_GM * JUPITER_IN_SUNS * x;
    const formula = keplerPeriod(star, a) / DAY;
    const pair = keplerPeriod(both, a) / DAY;
    // The path itself turns, so the planet comes back to the same side of it this much later.
    const late = (orbitAdvance(both, a, 0) / (2 * Math.PI)) * pair;
    return {
      formula,
      full: pair + late,
      effects: [
        {
          id: "pair",
          name: t("or.walk.pair"),
          size: pair - formula,
          words: () => t("or.walk.pair.words", { days: Math.abs(pair - formula).toFixed(2) }),
        },
        {
          id: "einstein",
          name: t("or.walk.einstein"),
          size: late,
          words: () => t("or.walk.einstein.words", { s: (late * DAY).toFixed(1) }),
        },
      ],
    };
  },
  prompt: { text: t("or.walk.try"), why: (edge) => t("or.walk.try.why", { edge }) },
};
