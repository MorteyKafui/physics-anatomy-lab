/** The walk: collectors of other and other metals, against eVₛ = hf − φ with the plate's φ. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/photoelectric-effect";
import { photonEnergy, stoppingVoltage } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { WORK, type PhotoState } from "./model";

const WAVELENGTH = 200;

export const PHOTO_WALK: Walk<PhotoState> = {
  lead: t("pe.walk.lead"),
  label: t("pe.walk.label"),
  unit: "eV",
  unitName: t("pe.unit.ev"),
  spec: { min: 2.4, max: 5.6, step: 0.1, decimals: 1, fine: 0.1, coarse: 0.5 },
  start: 2.4,
  formulaLabel: t("pe.walk.formula"),
  fullLabel: t("pe.walk.full"),
  answer: { unit: "V", decimals: 2 },
  gap: { unit: "V", decimals: 2, scale: 1 },
  step: () => 0.1,
  stepWords: () => t("pe.walk.step"),
  stepsName: t("pe.walk.steps"),
  at: (_, collector) => {
    const formula = photonEnergy(WAVELENGTH) - WORK.sodium;
    const full = -stoppingVoltage({ wavelength: WAVELENGTH, collector });
    return {
      formula,
      full,
      effects: [
        {
          id: "metal",
          name: t("pe.walk.metal"),
          size: full - formula,
          words: () => t("pe.walk.metal.words", { v: (collector - WORK.sodium).toFixed(2) }),
        },
      ],
    };
  },
  prompt: { text: t("pe.walk.try"), why: (edge) => t("pe.walk.try.why", { edge }) },
};
