/** The lamps' walk: one lamp turned down from its label's volts, against Ohm's law. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import { lampAt, ROOM } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { LAMP, type LampsState } from "./model";

/** As cold as a room can be in a sum: what the filament would do with nothing warming it. */
const NO_ROOM = 1;

export const LAMPS_WALK: Walk<LampsState> = {
  lead: t("lp.walk.lead"),
  label: t("lp.walk.label"),
  unit: t("lp.unit.v"),
  unitName: t("lp.unit.vName"),
  spec: { min: 0.5, max: 6, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 },
  start: 6,
  formulaLabel: t("lp.walk.formula"),
  fullLabel: t("lp.walk.full"),
  answer: { unit: t("lp.unit.ma"), decimals: 1 },
  gap: { unit: t("lp.unit.ma"), decimals: 1, scale: 1 },
  step: () => 1,
  stepWords: () => t("lp.walk.step"),
  stepsName: t("lp.walk.steps"),
  at: (_, volts) => {
    const now = lampAt(LAMP, volts);
    const formula = (volts * LAMP.amps * 1e3) / LAMP.volts;
    const full = now.current * 1e3;
    const alone = lampAt(LAMP, volts, NO_ROOM).current * 1e3;
    return {
      formula,
      full,
      effects: [
        {
          id: "cooler",
          name: t("lp.walk.cooler"),
          size: alone - formula,
          words: () =>
            t("lp.walk.cooler.words", {
              kelvin: now.temperature.toFixed(0),
              ohms: now.resistance.toFixed(0),
            }),
        },
        {
          id: "room",
          name: t("lp.walk.room"),
          size: full - alone,
          words: () =>
            t("lp.walk.room.words", {
              ma: Math.abs(full - alone).toFixed(3),
              kelvin: ROOM,
            }),
        },
      ],
    };
  },
  prompt: {
    text: t("lp.walk.try"),
    why: (edge) => t("lp.walk.try.why", { edge }),
  },
};
