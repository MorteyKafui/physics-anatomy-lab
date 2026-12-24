import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/doppler.json";
import {
  boomAt,
  coneAngle,
  crestsApart,
  dopplerPitch,
  heardAt,
  heardBehindCone,
  pitchAhead,
  pitchAheadIfSlow,
  pitchesLeftBehind,
} from "../src";

describe("a siren that goes past", () => {
  test("is heard as often as crests sent one by one arrive", () => {
    expect(fixture.cases).toHaveLength(72);
    for (const c of fixture.cases) {
      const now = heardAt(c, { ...c, speed: c.walks }, c.sound, c.seconds);
      const name = JSON.stringify(c);
      // Read between two crests, which come a few milliseconds apart.
      expect(Math.abs(now.ago - c.ago), name).toBeLessThan(5e-5);
      // Timed over one crest, where the pitch is falling fastest, it is out by a little.
      expect(Math.abs(now.pitch / c.heard - 1), name).toBeLessThan(2e-3);
    }
  });

  test("what is heard left the siren where it was, that far away", () => {
    const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
    fc.assert(
      fc.property(num(-300, 300), num(0.5, 80), num(-3, 3), (speed, aside, t) => {
        const siren = { pitch: 500, speed, start: -20 };
        const h = heardAt(siren, { along: 5, aside }, 343, t);
        return (
          h.ago > 0 &&
          Math.abs(Math.hypot(h.from - 5, aside) - h.distance) < 1e-6 &&
          Math.abs(h.from - (siren.start + speed * (t - h.ago))) < 1e-9
        );
      }),
    );
  });

  test("straight ahead and straight behind it gives the well-known pitches", () => {
    const siren = { pitch: 600, speed: 85.75, start: -100 };
    const on = { along: 0, aside: 0 };
    expect(heardAt(siren, on, 343, 0).pitch).toBeCloseTo(800, 9);
    expect(heardAt(siren, on, 343, 5).pitch).toBeCloseTo(480, 9);
    expect(pitchAhead(600, 85.75, 343)).toBeCloseTo(800, 9);
    expect(pitchAhead(600, -85.75, 343)).toBeCloseTo(480, 9);
    expect(crestsApart(600, 85.75, 343) * 800).toBeCloseTo(343, 9);
  });

  test("on one line every case is f (c ± vo) / (c ∓ vs)", () => {
    const c = 343;
    for (const source of [-60, 0, 60])
      for (const observer of [-45, 0, 45]) {
        // The siren on the left, so toward the listener is to the right, and back is to the left.
        const siren = { pitch: 500, speed: source, start: -100 };
        const listener = { along: 100, aside: 0, speed: -observer };
        const said = dopplerPitch(500, source, observer, c);
        expect(heardAt(siren, listener, c, 0.2).pitch).toBeCloseTo(said, 9);
        expect(said).toBeCloseTo((500 * (c + observer)) / (c - source), 9);
      }
    // One after the other at the same speed, nothing changes.
    expect(dopplerPitch(500, 80, -80, c)).toBeCloseTo(500, 12);
    // It is not only how fast they close up that counts, but which of them moves.
    expect(dopplerPitch(500, 100, 0, c)).toBeGreaterThan(dopplerPitch(500, 0, 100, c));
  });

  test("the rule for low speeds is out by the square of v/c", () => {
    for (const v of [1, 5, 20]) {
      const out = pitchAhead(700, v, 343) / pitchAheadIfSlow(700, v, 343) - 1;
      expect(out / (v / 343) ** 2).toBeCloseTo(1, 1);
    }
  });

  test("a siren as fast as sound is refused", () => {
    expect(() => pitchAhead(700, 343, 343)).toThrow(RangeError);
    expect(() =>
      heardAt({ pitch: 1, speed: 400, start: 0 }, { along: 0, aside: 1 }, 343, 0),
    ).toThrow(RangeError);
  });
});

describe("a siren faster than sound", () => {
  const near = (a: number, b: number, share: number, name: string) =>
    expect(Math.abs(a / b - 1), name).toBeLessThan(share);

  test("the boom and the two sounds after it are when and what a search over every wave finds", () => {
    expect(fixture.booms).toHaveLength(18);
    for (const b of fixture.booms) {
      const name = JSON.stringify(b);
      const listener = { along: 0, aside: b.aside };
      const boom = boomAt(b, listener, b.sound);
      expect(Math.abs(boom.time - b.time), name).toBeLessThan(2e-5);
      expect(Math.abs(boom.past - b.past), name).toBeLessThan(1e-2);
      expect(Math.abs(boom.from - b.from), name).toBeLessThan(5e-2);
      const [after, before] = heardBehindCone(b, listener, b.sound, b.time + b.later)!;
      near(after.pitch, b.after, 2e-3, name);
      // Below nothing in the search: it arrives last part first.
      expect(b.before).toBeLessThan(0);
      near(before.pitch, -b.before, 2e-3, name);
    }
  });

  test("nothing is heard before the cone, and every wave on it left at its angle", () => {
    const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
    fc.assert(
      fc.property(num(360, 900), num(1, 60), num(0.001, 2), (speed, aside, t) => {
        const siren = { pitch: 500, speed, start: -90 };
        const listener = { along: 4, aside };
        const boom = boomAt(siren, listener, 343);
        // From the siren, the listener is seen on the cone's edge just as the boom arrives.
        const seen = Math.atan2(aside, boom.past);
        const after = heardBehindCone(siren, listener, 343, boom.time + t)!;
        return (
          Math.abs(seen - coneAngle(speed, 343)) < 1e-9 &&
          Math.abs(Math.hypot(boom.from - 4, aside) - 343 * boom.ago) < 1e-6 &&
          heardBehindCone(siren, listener, 343, boom.time - 1e-6) === null &&
          after.every((h) => Math.abs(Math.hypot(h.from - 4, aside) - h.distance) < 1e-5) &&
          after[0].from > boom.from &&
          after[1].from < boom.from
        );
      }),
    );
  });

  test("twice as fast as sound the cone is 30 degrees, and far off the pitches settle", () => {
    expect((coneAngle(686, 343) * 180) / Math.PI).toBeCloseTo(30, 9);
    const siren = { pitch: 600, speed: 686, start: 0 };
    const [after, before] = heardBehindCone(siren, { along: 0, aside: 5 }, 343, 50)!;
    const [a, b] = pitchesLeftBehind(600, 686, 343);
    expect([a, b]).toEqual([200, 600]);
    expect(after.pitch).toBeCloseTo(a, 4);
    expect(before.pitch).toBeCloseTo(b, 4);
  });

  test("behind it the crests are further apart still, and ahead of it there are none", () => {
    expect(crestsApart(700, -480, 343)).toBeCloseTo(823 / 700, 12);
    expect(() => crestsApart(700, 480, 343)).toThrow(RangeError);
  });

  test("a siren no faster than sound has no cone", () => {
    for (const v of [0, 300, 343]) {
      expect(() => coneAngle(v, 343)).toThrow(RangeError);
      expect(() => boomAt({ pitch: 1, speed: v, start: 0 }, { along: 0, aside: 1 }, 343)).toThrow(
        RangeError,
      );
    }
  });
});
