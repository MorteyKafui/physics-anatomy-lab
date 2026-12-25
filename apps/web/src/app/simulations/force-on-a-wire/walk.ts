/** The wire's walk: made longer than the poles are, against F = BIL. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/force-on-a-wire";

import type { Walk } from "../_screen/walk";
import { forceOf, formulaOf, INITIAL, type WireState } from "./model";

export const WIRE_WALK: Walk<WireState> = {
  lead: t("fw.walk.lead"),
  label: t("fw.walk.label"),
  unit: "cm",
  unitName: t("fw.unit.cm"),
  spec: { min: 1, max: 10, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 1,
  formulaLabel: t("fw.walk.formula"),
  fullLabel: t("fw.walk.full"),
  answer: { unit: "mN", decimals: 2 },
  gap: { unit: "mN", decimals: 2, scale: 1 },
  step: () => 0.1,
  stepWords: () => t("fw.walk.step"),
  stepsName: t("fw.walk.steps"),
  at: (_, wire) => {
    const s = { ...INITIAL, wire };
    const [formula, full] = [formulaOf(s) * 1e3, forceOf(s) * 1e3];
    return {
      formula,
      full,
      effects: [
        {
          id: "fades",
          name: t("fw.walk.fades"),
          size: full - formula,
          words: () => t("fw.walk.fades.words", { p: ((full / formula) * 100).toFixed(0) }),
        },
      ],
    };
  },
  prompt: { text: t("fw.walk.try"), why: (edge) => t("fw.walk.try.why", { edge }) },
};
