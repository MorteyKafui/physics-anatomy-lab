/** The walk: a steel pin on water made thinner, against upthrust alone. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/floating-and-sinking";

import type { Walk } from "../_screen/walk";
import { pinShare, type FloatState } from "./model";

export const FLOAT_WALK: Walk<FloatState> = {
  lead: t("fl.walk.lead"),
  label: t("fl.walk.label"),
  unit: "mm",
  unitName: t("fl.unit.mm"),
  spec: { min: 0.6, max: 10, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 10,
  formulaLabel: t("fl.walk.formula"),
  fullLabel: t("fl.walk.full"),
  answer: { unit: "%", decimals: 0 },
  gap: { unit: "%", decimals: 0, scale: 1 },
  step: () => 10,
  stepWords: () => t("fl.walk.step"),
  stepsName: t("fl.walk.steps"),
  at: (_, mm) => {
    const share = pinShare(mm);
    const [formula, full] = [share.formula * 100, share.full * 100];
    return {
      formula,
      full,
      effects: [
        {
          id: "skin",
          name: t("fl.walk.skin"),
          size: full - formula,
          words: () =>
            t(full >= 100 ? "fl.walk.skin.holds" : "fl.walk.skin.words", { p: full.toFixed(0) }),
        },
      ],
    };
  },
  prompt: { text: t("fl.walk.try"), why: (edge) => t("fl.walk.try.why", { edge }) },
};
