import {
  cylinderRead,
  methodOfMixtures,
  mixturesPeak,
  MIXTURES_THERMOMETER,
  thermometerTruth,
  type MixturesBench,
} from "./method-of-mixtures";
import type { SolidBench } from "./method-of-mixtures-solid";

/**
 * The coach that unsticks, for the method of mixtures with water (Phase 8): the next cold volume
 * the question asks for, and the next thing to do in its run, in the order a careful student does
 * it: fill the calorimeter, fill the beaker, the lid on, start stirring, heat, pour at once, watch
 * the thermometer until it stops rising, read it, empty the calorimeter. Every temperature and
 * time comes from the heat model (method-of-mixtures.ts).
 */

export type MixturesMove =
  "fill-cold" | "fill-hot" | "lid" | "stir" | "heat" | "pour" | "wait" | "take" | "empty" | "done";

export interface MixturesGuide {
  /** The cold volume this run is for, cm³, or undefined once every one is read. */
  volume: number | undefined;
  next: MixturesMove;
  /** While waiting: when the thermometer stops rising, s after the pour, and its highest, °C. */
  peak?: { at: number; temperature: number };
}

/** The next of the question's cold volumes not yet read, or undefined when all are. */
export function nextVolume(read: readonly number[]): number | undefined {
  return methodOfMixtures.volumes.find((v) => !read.some((r) => Math.abs(r - v) < 0.5));
}

const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 0.5;

/**
 * Whether the thermometer has stopped rising t s after the pour: past its peak, or within a
 * division of it (what a student watching it sees as still).
 */
export function hasStopped(bench: MixturesBench, t: number): boolean {
  if (bench.pouredAfter === null) return false;
  const peak = mixturesPeak(bench);
  return (
    t >= peak.at ||
    peak.temperature - thermometerTruth(bench, t) <= MIXTURES_THERMOMETER.resolution / 2
  );
}

/**
 * The next thing to do. `read` holds the volumes already read, `heated` says the hot water has
 * reached 65 °C, `t` is the time since the pour, s, and `taken` says this pour's reading is in.
 */
export function mixturesGuide(
  bench: MixturesBench,
  read: readonly number[],
  { heated, t, taken }: { heated: boolean; t: number; taken: boolean },
): MixturesGuide {
  const poured = bench.pouredAfter !== null;
  if (poured) {
    const volume = bench.cold ?? undefined;
    if (taken) return { volume, next: "empty" };
    if (!hasStopped(bench, t)) return { volume, next: "wait", peak: mixturesPeak(bench) };
    return { volume, next: "take" };
  }
  const volume = nextVolume(read);
  if (volume === undefined) return { volume, next: "done" };
  if (!near(cylinderRead(bench, "cold"), volume)) return { volume, next: "fill-cold" };
  if (!near(cylinderRead(bench, "hot"), methodOfMixtures.hot.volume))
    return { volume, next: "fill-hot" };
  if (!bench.covered) return { volume, next: "lid" };
  if (!bench.stirring) return { volume, next: "stir" };
  if (!heated) return { volume, next: "heat" };
  return { volume, next: "pour" };
}

/** What the student does next with the hot solid. */
export type SolidMove =
  | "weigh-empty"
  | "fill"
  | "weigh-filled"
  | "weigh-solid"
  | "lid"
  | "stir"
  | "lift"
  | "put-in"
  | "wait"
  | "read"
  | "take"
  | "done";

/** A minute between readings, s: the question reads the thermometer every minute. */
export const SOLID_READ_EVERY = 60;

/**
 * The next thing to do with the hot solid, in the order a careful student does it: weigh the
 * empty calorimeter, fill it, weigh it again, weigh the solid, the lid on, start stirring, lift the
 * solid out of the boiling water, shake it and lower it in at once, then read the thermometer
 * every minute until it has fallen below its highest, and record the run. `lifted` says the solid
 * is out of the beaker; `t` is the time since it went in, s; `reads` the minutes' readings so far
 * (their times, s, and the readings, °C); `taken` says the run is recorded.
 */
export function solidGuide(
  bench: SolidBench,
  {
    lifted,
    t,
    reads,
    taken,
  }: {
    lifted: boolean;
    t: number;
    reads: readonly { t: number; reading: number }[];
    taken: boolean;
  },
): { next: SolidMove; nextReadAt?: number } {
  if (taken) return { next: "done" };
  if (bench.transfer === null) {
    const w = bench.weighed;
    if (w.empty === undefined) return { next: bench.water === null ? "weigh-empty" : "fill" };
    if (bench.water === null) return { next: "fill" };
    if (w.filled === undefined) return { next: "weigh-filled" };
    if (w.solid === undefined) return { next: "weigh-solid" };
    if (!bench.covered) return { next: "lid" };
    if (!bench.stirring) return { next: "stir" };
    return { next: lifted ? "put-in" : "lift" };
  }
  const highest = reads.reduce((a, r) => Math.max(a, r.reading), -Infinity);
  const fallen = reads.length >= 2 && reads[reads.length - 1]!.reading < highest;
  if (fallen) return { next: "take" };
  const nextReadAt = (reads.length + 1) * SOLID_READ_EVERY;
  return t >= nextReadAt ? { next: "read", nextReadAt } : { next: "wait", nextReadAt };
}
