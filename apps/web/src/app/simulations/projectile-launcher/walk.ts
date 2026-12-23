/** The launcher's walk: how fast the ball leaves, far past what the spring can do. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";
import { AIR_DENSITY, fly, rangeNoAir } from "@pa/physics";

import type { Walk } from "../_screen/walk";
import { launchOf, type LaunchState } from "./model";

export const LAUNCH_WALK: Walk<LaunchState> = {
  lead: t("pl.walk.lead"),
  label: t("pl.walk.label"),
  unit: t("pl.unit.ms"),
  unitName: t("pl.unit.msName"),
  spec: { min: 0.5, max: 20, step: 0.5, decimals: 1, fine: 0.5, coarse: 5 },
  start: 2,
  formulaLabel: t("pl.walk.formula"),
  fullLabel: t("pl.walk.full"),
  answer: { unit: t("pl.unit.m"), decimals: 2 },
  gap: { unit: t("pl.unit.cm"), decimals: 1, scale: 100 },
  step: () => 1,
  stepWords: () => t("pl.walk.step"),
  stepsName: t("pl.walk.steps"),
  at: (s, x) => {
    // The walk is about the air, so it is there whether or not the bench has any.
    const launch = { ...launchOf(s), speed: x, air: AIR_DENSITY };
    const formula = rangeNoAir(x, launch.angle, launch.height, launch.g);
    const lifted = fly(launch, { drag: false }).landing.x;
    const full = fly(launch).landing.x;
    const cm = (v: number) => {
      const size = Math.abs(v) * 100;
      return size.toFixed(size < 0.1 ? 3 : 1);
    };
    return {
      formula,
      full,
      effects: [
        {
          id: "drag",
          name: t("pl.walk.drag"),
          size: (full - lifted) * 100,
          words: () => t("pl.walk.drag.words", { cm: cm(full - lifted) }),
        },
        {
          id: "lift",
          name: t("pl.walk.lift"),
          size: (lifted - formula) * 100,
          words: () => t("pl.walk.lift.words", { cm: cm(lifted - formula) }),
        },
      ],
    };
  },
  prompt: { text: t("pl.walk.try"), why: (edge) => t("pl.walk.try.why", { edge }) },
};
