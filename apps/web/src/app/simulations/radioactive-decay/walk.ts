/** The walk: more and more arriving at the tube, against a tube that counts them all. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/radioactive-decay";
import { shownRate } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { DEAD, type DecayState } from "./model";

export const DECAY_WALK: Walk<DecayState> = {
  lead: t("rd.walk.lead"),
  label: t("rd.walk.label"),
  unit: "/s",
  unitName: t("rd.unit.each"),
  spec: { min: 10, max: 5000, step: 10, decimals: 0, fine: 10, coarse: 200 },
  start: 10,
  formulaLabel: t("rd.walk.formula"),
  fullLabel: t("rd.walk.full"),
  answer: { unit: "", decimals: 0 },
  gap: { unit: "", decimals: 0, scale: 1 },
  step: () => 20,
  stepWords: () => t("rd.walk.step"),
  stepsName: t("rd.walk.steps"),
  at: (_, arriving) => {
    const full = (1000 * shownRate(arriving, DEAD)) / arriving;
    return {
      formula: 1000,
      full,
      effects: [
        {
          id: "blind",
          name: t("rd.walk.blind"),
          size: full - 1000,
          words: () =>
            t("rd.walk.blind.words", {
              ms: (DEAD * 1000).toFixed(1),
              n: (1000 - full).toFixed(0),
            }),
        },
      ],
    };
  },
  prompt: { text: t("rd.walk.try"), why: (edge) => t("rd.walk.try.why", { edge }) },
};
