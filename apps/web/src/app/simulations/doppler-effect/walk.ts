/** The Doppler effect's walk: how fast it goes, up toward the speed of sound. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";
import { crestsApart, pitchAhead, pitchAheadIfSlow } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { SOUND, SPEED, type DopplerState } from "./model";

/** The smallest change in pitch most people can hear, as a share of it: about a tenth of a semitone. */
const HEARD = 0.006;

export const DOPPLER_WALK: Walk<DopplerState> = {
  lead: t("dp.walk.lead"),
  label: t("dp.walk.label"),
  unit: t("dp.unit.v"),
  unitName: t("dp.unit.vName"),
  spec: { ...SPEED, coarse: 10 },
  start: 10,
  formulaLabel: t("dp.walk.formula"),
  fullLabel: t("dp.walk.full"),
  answer: { unit: "Hz", decimals: 0 },
  gap: { unit: "Hz", decimals: 0, scale: 1 },
  step: (s) => HEARD * s.pitch,
  stepWords: (s) => t("dp.walk.step", { hz: (HEARD * s.pitch).toFixed(1) }),
  stepsName: t("dp.walk.steps"),
  at: (s, speed) => {
    const formula = pitchAheadIfSlow(s.pitch, speed, SOUND);
    const full = pitchAhead(s.pitch, speed, SOUND);
    return {
      formula,
      full,
      effects: [
        {
          id: "chases",
          name: t("dp.walk.chases"),
          size: full - formula,
          words: () =>
            t("dp.walk.chases.words", {
              a: (crestsApart(s.pitch, 0, SOUND) * 100).toFixed(1),
              b: (crestsApart(s.pitch, speed, SOUND) * 100).toFixed(1),
              hz: (full - formula).toFixed(0),
            }),
        },
      ],
    };
  },
  prompt: {
    text: t("dp.walk.try"),
    why: (edge) => t("dp.walk.try.why", { edge }),
  },
};
