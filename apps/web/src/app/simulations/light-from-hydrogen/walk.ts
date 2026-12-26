/** The walk: lighter and lighter nuclei, against one too heavy to move. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/light-from-hydrogen";
import { hydrogenLine } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import type { HydrogenState } from "./model";

export const HYDROGEN_WALK: Walk<HydrogenState> = {
  lead: t("lh.walk.lead"),
  label: t("lh.walk.label"),
  unit: "mₑ",
  unitName: t("lh.unit.electrons"),
  spec: { min: 100, max: 8000, step: 100, decimals: 0, fine: 100, coarse: 1000 },
  start: 8000,
  formulaLabel: t("lh.walk.formula"),
  fullLabel: t("lh.walk.full"),
  answer: { unit: "nm", decimals: 2 },
  gap: { unit: "nm", decimals: 2, scale: 1 },
  step: () => 0.1,
  stepWords: () => t("lh.walk.step"),
  stepsName: t("lh.walk.steps"),
  at: (_, nucleus) => {
    const formula = hydrogenLine(3, 2, 1e15) * 1e9;
    const full = hydrogenLine(3, 2, nucleus) * 1e9;
    return {
      formula,
      full,
      effects: [
        {
          id: "moves",
          name: t("lh.walk.moves"),
          size: full - formula,
          words: () => t("lh.walk.moves.words", { p: ((full / formula - 1) * 100).toFixed(3) }),
        },
      ],
    };
  },
  prompt: { text: t("lh.walk.try"), why: (edge) => t("lh.walk.try.why", { edge }) },
};
