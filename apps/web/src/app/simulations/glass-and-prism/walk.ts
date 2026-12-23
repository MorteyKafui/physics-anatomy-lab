/** The glass's walk: one prism, one index, and light of every colour. */
import { APEX } from "@pa/apparatus/glass-and-prism";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";
import { leastDeviation, prismDeviation, refractiveIndex } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { YELLOW, type GlassState } from "./model";

/** Air's own index, which the simple law takes as 1 (validation/pa_validation/slits_bench.py). */
const AIR = 1.000277;

export const GLASS_WALK: Walk<GlassState> = {
  lead: t("gp.walk.lead"),
  label: t("gp.walk.label"),
  unit: t("gp.unit.nm"),
  unitName: t("gp.unit.nmName"),
  spec: { min: 410, max: 700, step: 5, decimals: 0, fine: 5, coarse: 50 },
  start: 590,
  formulaLabel: t("gp.walk.formula"),
  fullLabel: t("gp.walk.full"),
  answer: { unit: "°", decimals: 1 },
  gap: { unit: "°", decimals: 2, scale: 1 },
  step: () => 0.5,
  stepWords: () => t("gp.walk.step"),
  stepsName: t("gp.walk.steps"),
  at: (s, nm) => {
    const yellow = refractiveIndex(s.material, YELLOW);
    // The prism stands where it turns yellow light least, as it is set in the laboratory.
    const { angle, deviation: formula } = leastDeviation(yellow, APEX);
    const own = refractiveIndex(s.material, nm);
    const coloured = prismDeviation(own, APEX, angle) ?? Number.NaN;
    const full = prismDeviation(own / AIR, APEX, angle) ?? Number.NaN;
    return {
      formula,
      full,
      effects: [
        {
          id: "colour",
          name: t("gp.walk.colour"),
          size: coloured - formula,
          words: () =>
            t("gp.walk.colour.words", {
              n: own.toFixed(3),
              yellow: yellow.toFixed(3),
              by: Math.abs(coloured - formula).toFixed(2),
            }),
        },
        {
          id: "air",
          name: t("gp.walk.air"),
          size: full - coloured,
          words: () => t("gp.walk.air.words", { by: Math.abs(full - coloured).toFixed(3) }),
        },
      ],
    };
  },
  prompt: {
    text: t("gp.walk.try"),
    why: (edge) => t("gp.walk.try.why", { edge }),
  },
};
