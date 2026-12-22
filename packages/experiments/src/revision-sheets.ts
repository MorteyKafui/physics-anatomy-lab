/**
 * Every practical's revision sheet, by practical: for the tests, which fail any practical in the
 * lab without one. The sheets pages import each practical's own module by path.
 */
import { LENS_REVISION } from "./revision-lens";
import { OHMS_LAW_REVISION } from "./revision-ohms-law";
import { PENDULUM_REVISION } from "./revision-pendulum";
import { PINS_REVISION } from "./revision-pins";
import type { RevisionPractical } from "./revision-sheet";
import { SOLID_REVISION } from "./revision-solid";
import { WATER_REVISION } from "./revision-water";

export const REVISION_PRACTICALS: readonly RevisionPractical<unknown>[] = [
  PENDULUM_REVISION,
  OHMS_LAW_REVISION,
  LENS_REVISION,
  PINS_REVISION,
  WATER_REVISION,
  SOLID_REVISION,
];
