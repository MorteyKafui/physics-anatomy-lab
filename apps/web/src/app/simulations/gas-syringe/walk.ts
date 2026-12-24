/** The gas's walk: how quickly the plunger is pushed, to half the space it has now. */
import { SYRINGE } from "@pa/apparatus/gas-syringe";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import { GASES, squeeze, vanDerWaalsPressure } from "@pa/physics";

import type { Prediction, Walk } from "../_screen/walk";
import { amountOf, kelvin, pressureOf, type GasState } from "./model";

const known = new Map<string, Prediction>();
function predict(s: GasState, seconds: number): Prediction {
  const [wall, from, to] = [kelvin(s.celsius), s.volume * 1e-6, (s.volume / 2) * 1e-6];
  const moles = amountOf(s);
  const gas = GASES[s.gas];
  const formula = 2 * pressureOf(s);
  const pushed = squeeze({ moles, wall, radius: SYRINGE.radius, from, to, seconds, gas }, 200);
  const warm = pushed.pressure / 1e3 - formula;
  const pull = vanDerWaalsPressure(moles, wall, to, gas) / 1e3 - formula;
  return {
    formula,
    full: formula + warm + pull,
    effects: [
      {
        id: "warm",
        name: t("gs.walk.warm"),
        size: warm,
        words: () =>
          t("gs.walk.warm.words", {
            rise: (pushed.temperature - wall).toFixed(0),
            kpa: warm.toFixed(0),
          }),
      },
      {
        id: "pull",
        name: t("gs.walk.pull"),
        size: pull,
        words: () => t("gs.walk.pull.words", { kpa: Math.abs(pull).toFixed(1) }),
      },
    ],
  };
}

export const GAS_WALK: Walk<GasState> = {
  lead: t("gs.walk.lead"),
  label: t("gs.walk.label"),
  unit: t("gs.unit.s"),
  unitName: t("gs.unit.sName"),
  spec: { min: 0.5, max: 60, step: 0.5, decimals: 1, fine: 0.5, coarse: 5 },
  start: 60,
  formulaLabel: t("gs.walk.formula"),
  fullLabel: t("gs.walk.full"),
  answer: { unit: t("gs.unit.kpa"), decimals: 0 },
  gap: { unit: t("gs.unit.kpa"), decimals: 0, scale: 1 },
  step: () => 10,
  stepWords: () => t("gs.walk.step"),
  stepsName: t("gs.walk.steps"),
  // Worked out once for each set-up and time: the whole slider is asked for at once.
  at: (s, seconds) => {
    const key = `${s.gas} ${s.volume} ${s.celsius} ${s.air} ${seconds}`;
    let p = known.get(key);
    if (!p) {
      if (known.size > 2000) known.clear();
      known.set(key, (p = predict(s, seconds)));
    }
    return p;
  },
  prompt: {
    text: t("gs.walk.try"),
    why: (edge) => t("gs.walk.try.why", { edge }),
  },
};
