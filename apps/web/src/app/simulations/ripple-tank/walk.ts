/** The ripple tank's walk: how fast the motor shakes the water, from long slow waves to short quick ones. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";
import { longWaveSpeed, speedWithoutSkin, waterWave } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import type { RippleState } from "./model";

/** Five waves measured with the rule to 1 mm at each end: how well one wave's length is known, cm. */
const READ = 0.2 / 5;

export const RIPPLE_WALK: Walk<RippleState> = {
  lead: t("rk.walk.lead"),
  label: t("rk.walk.label"),
  unit: t("rk.unit.hz"),
  unitName: t("rk.unit.hzName"),
  spec: { min: 0.5, max: 20, step: 0.5, decimals: 1, fine: 0.5, coarse: 5 },
  start: 1,
  formulaLabel: t("rk.walk.formula"),
  fullLabel: t("rk.walk.full"),
  answer: { unit: t("rk.unit.speed"), decimals: 1 },
  gap: { unit: t("rk.unit.speed"), decimals: 1, scale: 1 },
  step: (s) => READ * s.frequency,
  stepWords: (s) => t("rk.walk.step", { v: (READ * s.frequency).toFixed(1) }),
  stepsName: t("rk.walk.steps"),
  at: (s, frequency) => {
    const depth = s.depth / 1000;
    const formula = longWaveSpeed(depth) * 100;
    const bare = speedWithoutSkin(frequency, depth) * 100;
    const wave = waterWave(frequency, depth);
    const full = wave.speed * 100;
    return {
      formula,
      full,
      effects: [
        {
          id: "depth",
          name: t("rk.walk.depth"),
          size: bare - formula,
          words: () =>
            t("rk.walk.depth.words", {
              cm: (wave.length * 100).toFixed(1),
              v: (formula - bare).toFixed(1),
            }),
        },
        {
          id: "skin",
          name: t("rk.walk.skin"),
          size: full - bare,
          words: () => t("rk.walk.skin.words", { v: (full - bare).toFixed(1) }),
        },
      ],
    };
  },
  prompt: { text: t("rk.walk.try"), why: (edge) => t("rk.walk.try.why", { edge }) },
};
