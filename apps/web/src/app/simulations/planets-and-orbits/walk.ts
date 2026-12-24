/**
 * The orbit's walks: how heavy the planet is, or what is put round the Earth, on a circle where it
 * starts.
 */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import {
  EARTH_GM,
  JUPITER_IN_SUNS,
  keplerPeriod,
  MOON_IN_EARTHS,
  orbitAdvance,
  SUN_GM,
} from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { SCALES, type OrbitState } from "./model";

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
    const a = s.distance * SCALES.star.metres;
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

/** Once round in hours; a clock shows minutes. */
export const SATELLITE_WALK: Walk<OrbitState> = {
  lead: t("or.sat.walk.lead"),
  label: t("or.sat.walk.label"),
  unit: t("or.sat.walk.unit"),
  unitName: t("or.sat.walk.unitName"),
  spec: { min: 0.01, max: 5, step: 0.01, decimals: 2, fine: 0.01, coarse: 0.5 },
  start: 0.01,
  formulaLabel: t("or.walk.formula"),
  fullLabel: t("or.walk.full"),
  answer: { unit: t("or.unit.hours"), decimals: 3 },
  gap: { unit: t("or.unit.minutes"), decimals: 2, scale: 60 },
  step: () => 1,
  stepWords: () => t("or.sat.walk.step"),
  stepsName: t("or.unit.minutes"),
  at: (s, x) => {
    const a = s.out * SCALES.earth.metres;
    const formula = keplerPeriod(EARTH_GM, a) / SCALES.earth.seconds;
    const full = keplerPeriod(EARTH_GM * (1 + MOON_IN_EARTHS * x), a) / SCALES.earth.seconds;
    const minutes = (full - formula) * 60;
    return {
      formula,
      full,
      effects: [
        {
          id: "pair",
          name: t("or.sat.walk.pair"),
          size: minutes,
          words: () => t("or.sat.walk.pair.words", { minutes: Math.abs(minutes).toFixed(2) }),
        },
      ],
    };
  },
  prompt: { text: t("or.sat.walk.try"), why: (edge) => t("or.sat.walk.try.why", { edge }) },
};
