/** The capacitor's walk: charged plates pulled apart, where the field spills past their edges. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/capacitor";

import type { Walk } from "../_screen/walk";
import { capacitanceOf, formulaOf, INITIAL, type CapState } from "./model";

/** They start 2 mm apart with this across them. */
const FIRST = 100;

export const CAPACITOR_WALK: Walk<CapState> = {
  lead: t("cp.walk.lead"),
  label: t("cp.walk.label"),
  unit: "mm",
  unitName: t("cp.unit.mm"),
  spec: { min: 2, max: 50, step: 0.5, decimals: 1, fine: 0.5, coarse: 5 },
  start: 2,
  formulaLabel: t("cp.walk.formula"),
  fullLabel: t("cp.walk.full"),
  answer: { unit: "V", decimals: 0 },
  gap: { unit: "V", decimals: 0, scale: 1 },
  step: () => 10,
  stepWords: () => t("cp.walk.step"),
  stepsName: t("cp.walk.steps"),
  at: (_, gap) => {
    const plates = { across: INITIAL.across, slab: "air" } as const;
    const [first, now] = [
      { ...plates, gap: 2 },
      { ...plates, gap },
    ];
    const formula = (FIRST * formulaOf(first)) / formulaOf(now);
    const full = (FIRST * capacitanceOf(first)) / capacitanceOf(now);
    return {
      formula,
      full,
      effects: [
        {
          id: "spill",
          name: t("cp.walk.spill"),
          size: full - formula,
          words: () =>
            t("cp.walk.spill.words", {
              p: ((capacitanceOf(now) / formulaOf(now) - 1) * 100).toFixed(0),
            }),
        },
      ],
    };
  },
  prompt: { text: t("cp.walk.try"), why: (edge) => t("cp.walk.try.why", { edge }) },
};
