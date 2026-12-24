import { describe, expect, test } from "bun:test";

import {
  ASIDE,
  endOf,
  heard,
  INITIAL,
  lineOf,
  loudness,
  PITCH,
  readingsOf,
  SOUND,
  SPEED,
  type SirenState,
} from "../src/app/simulations/moving-siren/model";
import { MOVING_SIREN } from "../src/app/simulations/moving-siren/sim";
import { SIREN_WALK } from "../src/app/simulations/moving-siren/walk";
import { judge, survey } from "../src/app/simulations/_screen/walk";

const found = (id: string, s: SirenState, before: readonly SirenState[] = [INITIAL]) =>
  MOVING_SIREN.prompts.find((p) => p.id === id)!.found(s, before, {});

describe("the siren's numbers", () => {
  test("it opens as a fast ambulance, and drops by about 123 Hz", () => {
    const r = readingsOf(INITIAL);
    expect(SOUND).toBeCloseTo(343.2, 0);
    expect(r.ahead).toBeCloseTo((700 * SOUND) / (SOUND - 30), 6);
    expect(r.drop).toBeCloseTo(123.3, 0);
    // The waves still go at the speed of sound, on both sides.
    expect(r.ahead * r.shorter).toBeCloseTo(SOUND, 6);
    expect(r.behind * r.longer).toBeCloseTo(SOUND, 6);
  });

  test("what is heard falls all the way, between the pitches ahead and behind", () => {
    for (const speed of [1, 30, 171, SPEED.max])
      for (const aside of [ASIDE.min, ASIDE.max]) {
        const s = { ...INITIAL, speed, aside };
        const { ahead, behind } = readingsOf(s);
        let last = Infinity;
        for (let i = 0; i <= 50; i++) {
          const pitch = lineOf(s, (endOf(s) * i) / 50);
          expect(pitch).toBeLessThan(last);
          expect(pitch < ahead && pitch > behind).toBe(true);
          last = pitch;
        }
        // It has gone past, and been heard to, before the run is over.
        expect(last).toBeLessThan(s.pitch);
      }
    expect(lineOf(INITIAL, endOf(INITIAL) + 0.1)).toBeNaN();
  });

  test("standing still it is heard as it is, for as long as you like", () => {
    const still = { ...INITIAL, speed: 0 };
    expect(endOf(still)).toBe(Infinity);
    expect(lineOf(still, 500)).toBeCloseTo(700, 9);
    expect(readingsOf(still).drop).toBe(0);
  });

  test("it is loudest close by, and never louder than the player's most", () => {
    const near = { ...INITIAL, aside: 5 };
    expect(loudness(near, endOf(near) / 2)).toBe(1);
    expect(loudness(near, 0)).toBeLessThan(0.15);
  });

  test("the four things to find are where they should be", () => {
    expect(found("faster", { ...INITIAL, speed: 60 })).toBe(true);
    expect(found("faster", { ...INITIAL, speed: 45 })).toBe(false);
    expect(found("faster", { ...INITIAL, speed: 45, pitch: 1000 })).toBe(false);
    expect(found("aside", { ...INITIAL, aside: 40 })).toBe(true);
    expect(found("aside", { ...INITIAL, aside: 39 })).toBe(false);
    for (const pitch of [PITCH.min, PITCH.max]) {
      expect(found("octave", { ...INITIAL, pitch, speed: Math.round(SOUND / 3) })).toBe(true);
      expect(found("double", { ...INITIAL, pitch, speed: Math.round(SOUND / 2) })).toBe(true);
    }
    expect(found("octave", { ...INITIAL, speed: 100 })).toBe(false);
    expect(found("double", { ...INITIAL, speed: 160 })).toBe(false);
  });

  test("the simple rule holds for slow sirens and breaks at about an ambulance's speed", () => {
    for (const pitch of [PITCH.min, 700, PITCH.max]) {
      const [slow, fast] = survey(SIREN_WALK, { ...INITIAL, pitch }).stretches;
      expect([slow!.holds, fast!.holds]).toEqual([true, false]);
      expect(slow!.to).toBeGreaterThan(24);
      expect(slow!.to).toBeLessThan(28);
    }
    expect(judge(SIREN_WALK, INITIAL, 171.6).full).toBeCloseTo(1400, 0);
  });

  test("a share link opens on its set-up, and a broken one is kept in range", () => {
    const s = { pitch: 520, speed: 115, aside: 33 };
    const query = new URLSearchParams(MOVING_SIREN.encode(s)).toString();
    expect(MOVING_SIREN.decode(query, INITIAL)).toEqual(s);
    expect(MOVING_SIREN.decode("v=999&f=cat&d=-4", INITIAL)).toEqual({
      speed: 300,
      pitch: 700,
      aside: 5,
    });
    expect(heard(s, 0).ago).toBeGreaterThan(0);
  });
});
