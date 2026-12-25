/** The coil's walk: the magnet sent through faster than a hand can, against I = E ÷ R. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/magnet-and-coil";

import type { Walk } from "../_screen/walk";
import { henriesOf, ohmsOf, peakCurrent, peakOf, type CoilState } from "./model";

const TURNS = 600;

export const COIL_WALK: Walk<CoilState> = {
  lead: t("mc.walk.lead"),
  label: t("mc.walk.label"),
  unit: "m/s",
  unitName: t("mc.unit.ms"),
  spec: { min: 0.5, max: 30, step: 0.5, decimals: 1, fine: 0.5, coarse: 5 },
  start: 0.5,
  formulaLabel: t("mc.walk.formula"),
  fullLabel: t("mc.walk.full"),
  answer: { unit: "mA", decimals: 0 },
  gap: { unit: "mA", decimals: 1, scale: 1 },
  step: () => 5,
  stepWords: () => t("mc.walk.step"),
  stepsName: t("mc.walk.steps"),
  at: (_, speed) => {
    const s = { turns: TURNS, speed, open: false };
    const formula = (peakOf(s) / ohmsOf(TURNS)) * 1e3;
    const full = peakCurrent(s) * 1e3;
    return {
      formula,
      full,
      effects: [
        {
          id: "own",
          name: t("mc.walk.own"),
          size: full - formula,
          words: () =>
            t("mc.walk.own.words", {
              p: ((full / formula) * 100).toFixed(0),
              ms: ((henriesOf(TURNS) / ohmsOf(TURNS)) * 1e3).toFixed(2),
            }),
        },
      ],
    };
  },
  prompt: { text: t("mc.walk.try"), why: (edge) => t("mc.walk.try.why", { edge }) },
};
