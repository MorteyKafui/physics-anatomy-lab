/** The laser and slits' walk: how fine the slits are, with the laser and the screen as they stand. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";
import { AIR_INDEX, brightFringe, fringeSpacing } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { lightOf, type SlitsState } from "./model";

export const SLITS_WALK: Walk<SlitsState> = {
  lead: t("ls.walk.lead"),
  label: t("ls.walk.label"),
  unit: t("ls.walk.unit"),
  unitName: t("ls.walk.unitName"),
  spec: { min: 20, max: 600, step: 10, decimals: 0, fine: 10, coarse: 100 },
  start: 100,
  formulaLabel: t("ls.walk.formula"),
  fullLabel: t("ls.walk.full"),
  answer: { unit: t("ls.unit.mm"), decimals: 1 },
  gap: { unit: t("ls.unit.mm"), decimals: 1, scale: 1 },
  step: () => 1,
  stepWords: () => t("ls.walk.step"),
  stepsName: t("ls.walk.steps"),
  at: (s, x) => {
    const { wavelength, distance } = lightOf(s);
    const spacing = 1e-3 / x;
    const formula = fringeSpacing(wavelength, distance, spacing) * 1e3;
    const wide = (brightFringe(1, wavelength, distance, spacing) ?? Number.NaN) * 1e3;
    const full = (brightFringe(1, wavelength, distance, spacing, AIR_INDEX) ?? Number.NaN) * 1e3;
    return {
      formula,
      full,
      effects: [
        {
          id: "angle",
          name: t("ls.walk.angle"),
          size: wide - formula,
          words: () => t("ls.walk.angle.words", { mm: (wide - formula).toFixed(2) }),
        },
        {
          id: "air",
          name: t("ls.walk.air"),
          size: full - wide,
          words: () => t("ls.walk.air.words", { mm: Math.abs(full - wide).toFixed(3) }),
        },
      ],
    };
  },
  prompt: {
    text: t("ls.walk.try"),
    why: (edge) => t("ls.walk.try.why", { edge }),
  },
};
