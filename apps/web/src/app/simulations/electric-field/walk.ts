/** The field's walk: two charged spheres brought together, against Coulomb's law for two points. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electric-field";

import type { Walk } from "../_screen/walk";
import { CASES, INITIAL, pushOf, type FieldState } from "./model";

export const FIELD_WALK: Walk<FieldState> = {
  lead: t("ef.walk.lead"),
  label: t("ef.walk.label"),
  unit: "cm",
  unitName: t("ef.unit.cm"),
  spec: { min: 4.5, max: 24, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 24,
  formulaLabel: t("ef.walk.formula"),
  fullLabel: t("ef.walk.full"),
  answer: { unit: "µN", decimals: 1 },
  gap: { unit: "µN", decimals: 1, scale: 1 },
  step: () => 1,
  stepWords: () => t("ef.walk.step"),
  stepsName: t("ef.walk.steps"),
  at: (_, cm) => {
    const [a, b] = CASES.opposite.balls!;
    const push = pushOf({
      ...INITIAL,
      count: 2,
      balls: [{ ...a, x: -cm / 2 }, { ...b, x: cm / 2 }, INITIAL.balls[2]],
    });
    // They pull: a pull is given as a positive number.
    const [formula, full] = [-push.formula * 1e6, -push.full * 1e6];
    return {
      formula,
      full,
      effects: [
        {
          id: "moves",
          name: t("ef.walk.moves"),
          size: full - formula,
          words: () =>
            t("ef.walk.moves.words", {
              cm: (cm - 4).toFixed(1),
              more: ((full / formula - 1) * 100).toFixed(1),
            }),
        },
      ],
    };
  },
  prompt: { text: t("ef.walk.try"), why: (edge) => t("ef.walk.try.why", { edge }) },
};
