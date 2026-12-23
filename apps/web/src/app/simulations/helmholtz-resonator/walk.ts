/** The singing flask's walk: how wide its neck is, with the water and the air on the bench. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";
import { dampedFactor, helmholtz } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { FLASK, FREQUENCY, type FlaskState } from "./model";

/** This flask's own neck, cm. */
const OWN = FLASK.neckRadius * 200;

export const FLASK_WALK: Walk<FlaskState> = {
  lead: t("hz.walk.lead"),
  label: t("hz.walk.label"),
  unit: t("hz.unit.cm"),
  unitName: t("hz.unit.cmName"),
  spec: { min: 0.4, max: 4, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: OWN,
  formulaLabel: t("hz.walk.formula"),
  fullLabel: t("hz.walk.full"),
  answer: { unit: t("hz.unit.hz"), decimals: 2 },
  gap: { unit: t("hz.unit.hz"), decimals: 2, scale: 1 },
  step: () => FREQUENCY.step,
  stepWords: () => t("hz.walk.step", { f: FREQUENCY.step }),
  stepsName: t("hz.walk.steps"),
  at: (s, x) => {
    const flask = { ...FLASK, neckRadius: x / 200 };
    const state = { waterVolume: s.water * 1e-6, temperatureC: s.temperature };
    const formula = helmholtz.resonantFrequency(flask, state) ?? Number.NaN;
    const pipe = helmholtz.resonantFrequencyNeckPipe(flask, state) ?? Number.NaN;
    const full = pipe * (dampedFactor(flask.q) ?? Number.NaN);
    return {
      formula,
      full,
      effects: [
        {
          id: "neck",
          name: t("hz.walk.neck"),
          size: pipe - formula,
          words: () => t("hz.walk.neck.words", { f: Math.abs(pipe - formula).toFixed(2) }),
        },
        {
          id: "damping",
          name: t("hz.walk.damp"),
          size: full - pipe,
          words: () => t("hz.walk.damp.words", { f: Math.abs(full - pipe).toFixed(2) }),
        },
      ],
    };
  },
  prompt: {
    text: t("hz.walk.try"),
    why: (x) => t("hz.walk.try.why", { x, own: OWN.toFixed(1) }),
  },
};
