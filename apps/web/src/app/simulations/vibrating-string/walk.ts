/** The vibrating string's walk: how far the wire swings, from the set-up on the bench. */
import { SONOMETER_SETUP } from "@pa/apparatus/sonometer";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";
import {
  dampedFactor,
  sonometerWireById,
  stiffnessFactor,
  stretchFactor,
  stretchTension,
} from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { INITIAL, LENGTH, readingsOf, type StringState } from "./model";

/** What one 1 mm step of the bridge does to the note, Hz: f₁ goes as 1/l. */
const step = (s: StringState) => (readingsOf(s).f1 * LENGTH.step) / s.length;

export const STRING_WALK: Walk<StringState> = {
  lead: t("vs.walk.lead"),
  label: t("vs.walk.label"),
  unit: t("sim.unit.mm"),
  unitName: t("sim.unit.mmName"),
  spec: { min: 0.1, max: 5, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 0.5,
  formulaLabel: t("vs.walk.formula"),
  fullLabel: t("vs.walk.full"),
  answer: { unit: t("vs.unit.hz"), decimals: 2 },
  gap: { unit: t("vs.unit.hz"), decimals: 2, scale: 1 },
  step,
  stepWords: (s) => t("vs.walk.step", { f: step(s).toFixed(2) }),
  stepsName: t("vs.walk.steps"),
  at: (s, x) => {
    const { f1, tension } = readingsOf(s);
    const wire = (sonometerWireById(s.wire) ?? sonometerWireById(INITIAL.wire))!;
    const l = s.length / 100;
    const a = x / 1000;
    const stretch = stretchFactor(wire, tension, l, a) ?? Number.NaN;
    const stiff = stiffnessFactor(wire, tension, l) ?? Number.NaN;
    const damped = dampedFactor(SONOMETER_SETUP.q) ?? Number.NaN;
    const by = (factor: number) => f1 * (factor - 1);
    return {
      formula: f1,
      full: f1 * stretch * stiff * damped,
      effects: [
        {
          id: "stretch",
          name: t("vs.walk.stretch"),
          size: by(stretch),
          words: () =>
            t("vs.walk.stretch.words", {
              n: (stretchTension(wire, l, a) ?? Number.NaN).toFixed(2),
              f: by(stretch).toFixed(2),
            }),
        },
        {
          id: "stiffness",
          name: t("vs.walk.stiff"),
          size: by(stiff),
          words: () => t("vs.walk.stiff.words", { f: by(stiff).toFixed(2) }),
        },
        {
          id: "damping",
          name: t("vs.walk.damp"),
          size: by(damped),
          words: () => t("vs.walk.damp.words", { f: Math.abs(by(damped)).toFixed(3) }),
        },
      ],
    };
  },
  prompt: { text: t("vs.walk.try"), why: (x) => t("vs.walk.try.why", { x }) },
};
