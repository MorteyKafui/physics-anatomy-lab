import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/doppler.json";
import { crestsApart, dopplerPitch, heardAt, pitchAhead, pitchAheadIfSlow } from "../src";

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
