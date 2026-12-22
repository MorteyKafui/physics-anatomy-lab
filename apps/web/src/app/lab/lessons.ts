import { simplePendulum } from "@pa/experiments";
import type { Lesson } from "@pa/experiments/lesson";
import { LENS_LESSON } from "@pa/experiments/lesson-lens";
import { OHMS_LAW_LESSON } from "@pa/experiments/lesson-ohms-law";
import { PENDULUM_LESSON } from "@pa/experiments/lesson-pendulum";
import { PINS_LESSON } from "@pa/experiments/lesson-pins";
import { SOLID_LESSON } from "@pa/experiments/lesson-solid";
import { WATER_LESSON } from "@pa/experiments/lesson-water";

/**
 * Every practical's lesson details, for the pages that show any practical (the experiment pages
 * and Review). A lab imports only its own module.
 */
export const LESSONS: Readonly<
  Record<string, { lesson: Lesson; params?: Record<string, string | number> }>
> = {
  "simple-pendulum": { lesson: PENDULUM_LESSON, params: { swings: simplePendulum.swings } },
  "ohms-law": { lesson: OHMS_LAW_LESSON },
  "converging-lens": { lesson: LENS_LESSON },
  "converging-lens-pins": { lesson: PINS_LESSON },
  "method-of-mixtures": { lesson: WATER_LESSON },
  "method-of-mixtures-solid": { lesson: SOLID_LESSON },
};
