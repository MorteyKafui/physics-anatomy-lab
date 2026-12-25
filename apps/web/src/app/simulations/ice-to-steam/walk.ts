/** The walk: a weaker and weaker heater, against a time worked out with nothing lost. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ice-to-steam";

import type { Walk } from "../_screen/walk";
import { beginsAt, bookBoils, INITIAL, LOSS, momentOf, needs, type IceState } from "./model";

export const ICE_WALK: Walk<IceState> = {
  lead: t("is.walk.lead"),
  label: t("is.walk.label"),
  unit: "W",
  unitName: t("is.unit.w"),
  spec: { min: 50, max: 2000, step: 10, decimals: 0, fine: 10, coarse: 100 },
  start: 2000,
  formulaLabel: t("is.walk.formula"),
  fullLabel: t("is.walk.full"),
  answer: { unit: "min", decimals: 1 },
  gap: { unit: "min", decimals: 1, scale: 1 },
  step: () => 0.5,
  stepWords: () => t("is.walk.step"),
  stepsName: t("is.walk.steps"),
  at: (_, power) => {
    const s = { ...INITIAL, power };
    const [formula, full] = [bookBoils(s), beginsAt(s, "boiling")];
    const n = needs(s);
    const lost = momentOf(s, full).lost / 1e3;
    return {
      formula,
      full,
      effects: [
        {
          id: "room",
          name: t("is.walk.room"),
          size: full - formula,
          words: () =>
            t("is.walk.room.words", {
              q: lost.toFixed(0),
              n: (n.ice + n.melting + n.water).toFixed(0),
              w: (LOSS.bare * 80).toFixed(0),
            }),
        },
      ],
    };
  },
  prompt: { text: t("is.walk.try"), why: (edge) => t("is.walk.try.why", { edge }) },
};
