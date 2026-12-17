import { describe, expect, test } from "bun:test";
import type { Json } from "@pa/engine";

import {
  convergingLens,
  hotSolid,
  lensPins,
  LIVE_PARTS,
  liveReadings,
  liveShown,
  methodOfMixtures,
  ohmsLaw,
  PENDULUM_LIVE,
  LENS_LIVE,
  OHMS_LAW_LIVE,
  simplePendulum,
} from "../src";

/** Every practical in the lab must show its readings as tiles. */
const LAB = [
  simplePendulum.id,
  ohmsLaw.id,
  convergingLens.id,
  lensPins.id,
  methodOfMixtures.id,
  hotSolid.id,
];
const reading = (id: string, data: Record<string, Json>) => ({ id, data: data as Json });

describe("every practical in the lab has tiles", () => {
  test.each(LAB)("%s", (id) => {
    expect(LIVE_PARTS.map((p) => p.experiment)).toContain(id);
  });
});

describe("the pendulum, from its own readings", () => {
  const a = reading("a", { l: 0.6, t: 31.12 });
  const b = reading("b", { l: 0.8, t: 35.93 });

  test("no reading: no tiles and nothing changed", () => {
    const live = liveReadings(PENDULUM_LIVE, []);
    expect(live.tiles).toEqual([]);
    expect(live.note).toBeUndefined();
    expect(live.target).toBe(5);
  });

  test("one reading: its tiles, nothing to compare yet", () => {
    const live = liveReadings(PENDULUM_LIVE, [a]);
    expect(live.tiles.map(liveShown)).toEqual(["60.0", "31.12", "1.556", "2.421"]);
    expect(live.changed).toEqual([]);
    expect(live.note).toBeUndefined();
  });

  test("two readings: what changed, with the student's own factors", () => {
    const live = liveReadings(PENDULUM_LIVE, [a, b]);
    expect(live.count).toBe(2);
    expect(live.changed.map((c) => `${liveShown(c.from)} → ${liveShown(c.to)}`)).toEqual([
      "60.0 → 80.0",
      "31.12 → 35.93",
      "1.556 → 1.796",
      "2.421 → 3.227",
    ]);
    expect(live.note).toEqual({
      key: "lab.live.why.simple-pendulum",
      params: { lf: "1.33", t2f: "1.33" },
    });
  });

  test("a timing counted from one shows its own factor, not the model's", () => {
    // 19 swings timed and divided by 20: T² comes out short, so its factor no longer matches l's.
    const wrong = reading("c", { l: 0.8, t: 34.13 });
    const live = liveReadings(PENDULUM_LIVE, [a, wrong]);
    expect(live.note?.params).toEqual({ lf: "1.33", t2f: "1.20" });
  });

  test("the same length timed again is a repeat, and one setting", () => {
    const again = reading("d", { l: 0.6, t: 31.15 });
    const live = liveReadings(PENDULUM_LIVE, [a, again]);
    expect(live.note).toEqual({ key: "lab.live.why.repeat" });
    expect(live.count).toBe(2);
    expect(live.settings).toBe(1);
  });

  test("a reading that is not one is left out", () => {
    expect(liveReadings(PENDULUM_LIVE, [a, reading("x", { note: "hi" })]).count).toBe(1);
  });
});

describe("the others, from their own readings", () => {
  test("Ohm's law: PJ in cm, I and V to the meters' places", () => {
    const live = liveReadings(OHMS_LAW_LIVE, [
      reading("a", { pj: 0.4, current: 0.6, voltage: 2.1 }),
      reading("b", { pj: 0.6, current: 0.72, voltage: 1.9 }),
    ]);
    expect(live.tiles.map(liveShown)).toEqual(["60.0", "0.72", "1.90"]);
    expect(live.note?.key).toBe("lab.live.why.ohms-law");
  });

  test("lens: 1/u + 1/v is the same for a careful pair", () => {
    const base = { blur: 0, sharpestAt: 0, s: 0, viewAngleDeg: 0, offAxis: 0 };
    const live = liveReadings(LENS_LIVE, [
      reading("a", { ...base, u: 30, v: 30 }),
      reading("b", { ...base, u: 20, v: 60 }),
    ]);
    expect(live.note).toEqual({ key: "lab.live.why.lens", params: { a: "0.0667", b: "0.0667" } });
  });
});
