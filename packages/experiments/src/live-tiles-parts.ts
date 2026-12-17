// Every practical's live tiles, for the tests; a lab imports its own part by path.
import { LENS_LIVE } from "./live-tiles-lens";
import { OHMS_LAW_LIVE } from "./live-tiles-ohms-law";
import { PENDULUM_LIVE } from "./live-tiles-pendulum";
import { PINS_LIVE } from "./live-tiles-pins";
import { SOLID_LIVE } from "./live-tiles-solid";
import { WATER_LIVE } from "./live-tiles-water";

export { LENS_LIVE, OHMS_LAW_LIVE, PENDULUM_LIVE, PINS_LIVE, SOLID_LIVE, WATER_LIVE };

export const LIVE_PARTS = [
  PENDULUM_LIVE,
  OHMS_LAW_LIVE,
  LENS_LIVE,
  PINS_LIVE,
  WATER_LIVE,
  SOLID_LIVE,
] as const;
