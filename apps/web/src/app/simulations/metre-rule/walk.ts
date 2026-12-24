/** The metre rule's walk: how far the knife edge is moved from the rule's middle. */
import { METRE_RULE } from "@pa/apparatus/metre-rule";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/metre-rule";
import { momentOf } from "@pa/physics";

import type { Effect, Walk } from "../_screen/walk";
import { distanceOf, G, ruleOf, type RuleState } from "./model";

/** The loads keep their distances from the knife edge as it moves, cm; none is nearer than this. */
const NEAREST = 5;
const arm = (cm: number) => Math.max(NEAREST, cm);

export const RULE_WALK: Walk<RuleState> = {
  lead: t("ru.walk.lead"),
  label: t("ru.walk.label"),
  unit: t("ru.unit.cm"),
  unitName: t("ru.unit.cmName"),
  spec: { min: 0, max: 30, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 },
  start: 0,
  formulaLabel: t("ru.walk.formula"),
  fullLabel: t("ru.walk.full"),
  answer: { unit: t("ru.unit.g"), decimals: 0 },
  gap: { unit: t("ru.unit.g"), decimals: 0, scale: 1 },
  step: () => 10,
  stepWords: () => t("ru.walk.step"),
  stepsName: t("ru.walk.steps"),
  at: (s, moved) => {
    const [orange, blue] = [arm(distanceOf(s, s.orange)), arm(distanceOf(s, s.blue))];
    const formula = (s.orange.grams * orange) / blue;
    // The knife edge goes to the right of the middle, so the wood pulls on orange's side.
    const parts = ruleOf({ ...s, pivot: 50 + moved });
    const grams = parts.map((b) => (-momentOf(b, G) / G / (blue / 100)) * 1000);
    const wood = grams[0]!;
    const plate = grams[1];
    const effects: Effect[] = [
      {
        id: "wood",
        name: t("ru.walk.wood"),
        size: wood,
        words: () => t("ru.walk.wood.words", { cm: moved.toFixed(1), g: wood.toFixed(0) }),
      },
    ];
    if (plate !== undefined)
      effects.push({
        id: "plate",
        name: t("ru.walk.plate"),
        size: plate,
        words: () =>
          t("ru.walk.plate.words", {
            cm: (METRE_RULE.plate.at - 50 - moved).toFixed(1),
            g: Math.abs(plate).toFixed(0),
          }),
      });
    return { formula, full: formula + wood + (plate ?? 0), effects };
  },
  prompt: {
    text: t("ru.walk.try"),
    why: (edge) => t("ru.walk.try.why", { edge }),
  },
};
