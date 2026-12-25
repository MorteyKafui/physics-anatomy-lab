/** The walk: a stronger and stronger gun, against v = √(2eV/m). */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electron-beam";
import { beamSpeed, simpleSpeed } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import type { BeamState } from "./model";

const LIGHT = 299792458;

export const BEAM_WALK: Walk<BeamState> = {
  lead: t("eb.walk.lead"),
  label: t("eb.walk.label"),
  unit: "kV",
  unitName: t("eb.unit.kv"),
  spec: { min: 1, max: 1000, step: 1, decimals: 0, fine: 1, coarse: 50 },
  start: 1,
  formulaLabel: t("eb.walk.formula"),
  fullLabel: t("eb.walk.full"),
  answer: { unit: "%", decimals: 1 },
  gap: { unit: "%", decimals: 1, scale: 1 },
  step: () => 1,
  stepWords: () => t("eb.walk.step"),
  stepsName: t("eb.walk.steps"),
  at: (_, kilovolts) => {
    const [formula, full] = [simpleSpeed, beamSpeed].map(
      (speed) => (100 * speed(kilovolts * 1e3)) / LIGHT,
    ) as [number, number];
    return {
      formula,
      full,
      effects: [
        {
          id: "light",
          name: t("eb.walk.light"),
          size: full - formula,
          words: () =>
            t(formula >= 100 ? "eb.walk.light.past" : "eb.walk.light.words", {
              p: full.toFixed(0),
              g: (1 + kilovolts / 511).toFixed(2),
            }),
        },
      ],
    };
  },
  prompt: { text: t("eb.walk.try"), why: (edge) => t("eb.walk.try.why", { edge }) },
};
