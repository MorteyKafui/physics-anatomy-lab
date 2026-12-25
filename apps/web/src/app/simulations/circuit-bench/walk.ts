/** The bench's walk: two equal resistors made bigger, and a voltmeter that takes a share of its own. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";

import type { Walk } from "../_screen/walk";
import { CELL, METERS, sharedVolts, type BenchState } from "./model";

/** Four cells, whose push two equal resistors halve. */
const EMF = 4 * CELL.emf;

export const CIRCUIT_WALK: Walk<BenchState> = {
  lead: t("cb.walk.lead"),
  label: t("cb.walk.label"),
  unit: "kΩ",
  unitName: t("cb.unit.kiloohms"),
  spec: { min: 0.1, max: 20, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 0.1,
  formulaLabel: t("cb.walk.formula"),
  fullLabel: t("cb.walk.full"),
  answer: { unit: "V", decimals: 2 },
  gap: { unit: "V", decimals: 2, scale: 1 },
  step: () => 0.1,
  stepWords: () => t("cb.walk.step"),
  stepsName: t("cb.walk.steps"),
  at: (_, kilo) => {
    const ohms = kilo * 1e3;
    const full = sharedVolts(ohms, "needle");
    // What the cells' own resistance takes, with no meter there.
    const alone = (EMF * ohms) / (2 * ohms + 4 * CELL.inside);
    return {
      formula: EMF / 2,
      full,
      effects: [
        {
          id: "meter",
          name: t("cb.walk.meter"),
          size: full - alone,
          words: () =>
            t("cb.walk.meter.words", {
              ma: ((full / METERS.needle) * 1e3).toFixed(2),
              own: ((full / ohms) * 1e3).toFixed(2),
            }),
        },
        {
          id: "cells",
          name: t("cb.walk.cells"),
          size: alone - EMF / 2,
          words: () => t("cb.walk.cells.words", { v: (EMF / 2 - alone).toFixed(4) }),
        },
      ],
    };
  },
  prompt: { text: t("cb.walk.try"), why: (edge) => t("cb.walk.try.why", { edge }) },
};
