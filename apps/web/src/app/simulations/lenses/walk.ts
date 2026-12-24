/** The lenses' walk: how wide the lens is open, and where the light from its edge really goes. */
import { LENS_WIDTH } from "@pa/apparatus/lenses";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";
import { focusOfLevelRay, lensForFocalLength, type SphericalLens } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { FOCAL, OPENING, type LensState } from "./model";

/** The box's lenses, in ordinary glass (docs/content/converging-lens-brief.md). */
const GLASS = 1.52;
const LENSES = new Map<number, SphericalLens>(
  FOCAL.flatMap((f) => [f, -f]).map((f) => [f, lensForFocalLength(f, GLASS, LENS_WIDTH)]),
);

export const LENS_WALK: Walk<LensState> = {
  lead: t("le.walk.lead"),
  label: t("le.walk.label"),
  unit: t("le.unit.cm"),
  unitName: t("le.unit.cmName"),
  spec: { ...OPENING, max: 3.9 },
  start: 1,
  formulaLabel: t("le.walk.formula"),
  fullLabel: t("le.walk.full"),
  answer: { unit: t("le.unit.cm"), decimals: 2 },
  gap: { unit: t("le.unit.mm"), decimals: 1, scale: 10 },
  step: () => 1,
  stepWords: () => t("le.walk.step"),
  stepsName: t("le.walk.steps"),
  at: (s, x) => {
    const lens = LENSES.get(s.focalLength)!;
    const formula = s.focalLength;
    const middle = focusOfLevelRay(lens, 0.001);
    const full = focusOfLevelRay(lens, x / 2);
    const [round, thick] = [(full - middle) * 10, (middle - formula) * 10];
    return {
      formula,
      full,
      effects: [
        {
          id: "round",
          name: t("le.walk.round"),
          size: round,
          words: () =>
            t(formula < 0 ? "le.walk.round.thin" : "le.walk.round.words", {
              mm: Math.abs(round).toFixed(1),
            }),
        },
        {
          id: "thick",
          name: t("le.walk.thick"),
          size: thick,
          words: () =>
            t(formula < 0 ? "le.walk.thick.thin" : "le.walk.thick.words", {
              mm: Math.abs(thick).toFixed(1),
            }),
        },
      ],
    };
  },
  prompt: {
    text: t("le.walk.try"),
    why: (edge) => t("le.walk.try.why", { edge }),
  },
};
