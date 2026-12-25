/** The circuit's walk: at its peak, with less and less resistance, against I = V ÷ R. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ac-circuit";

import type { Walk } from "../_screen/walk";
import { answerOf, INITIAL, ownOhms, tunedOf, type AcState } from "./model";

export const AC_WALK: Walk<AcState> = {
  lead: t("ac.walk.lead"),
  label: t("ac.walk.label"),
  unit: "Ω",
  unitName: t("ac.unit.ohm"),
  spec: { min: 5, max: 300, step: 5, decimals: 0, fine: 5, coarse: 50 },
  start: 300,
  formulaLabel: t("ac.walk.formula"),
  fullLabel: t("ac.walk.full"),
  answer: { unit: "mA", decimals: 0 },
  gap: { unit: "mA", decimals: 1, scale: 1 },
  step: () => 1,
  stepWords: () => t("ac.walk.step"),
  stepsName: t("ac.walk.steps"),
  at: (_, ohms) => {
    const s = { ...INITIAL, ohms, hertz: tunedOf(INITIAL) };
    const formula = (s.volts / ohms) * 1e3;
    const full = answerOf(s).current * 1e3;
    const own = ownOhms(s.henries);
    return {
      formula,
      full,
      effects: [
        {
          id: "own",
          name: t("ac.walk.own"),
          size: full - formula,
          words: () =>
            t("ac.walk.own.words", {
              r: own.toFixed(1),
              p: ((own / (own + ohms)) * 100).toFixed(0),
            }),
        },
      ],
    };
  },
  prompt: { text: t("ac.walk.try"), why: (edge) => t("ac.walk.try.why", { edge }) },
};
