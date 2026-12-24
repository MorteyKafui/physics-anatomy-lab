import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/balance.json";
import { centreOfGravity, momentOf, restingTilt, rodSpin, swing, type Hung } from "../src";

const G = 9.80665;
const free = { g: G, damping: 0.02, stop: 3, bounce: 0 };
const bodiesOf = (c: (typeof fixture.cases)[number]): Hung[] => [
  { mass: c.rule, at: c.middle, below: c.below, spin: rodSpin(c.rule, c.length) },
  ...c.loads.map(([mass, at, below]) => ({ mass: mass!, at: at!, below: below! })),
];

describe("a beam on a knife edge", () => {
  test("rests and swings as the one whose weights lie lowest", () => {
    expect(fixture.cases).toHaveLength(30);
    for (const c of fixture.cases) {
      const bodies = bodiesOf(c);
      const name = JSON.stringify(c);
      expect(Math.abs(restingTilt(bodies) - c.rest), name).toBeLessThan(1e-6);
      const now = swing(bodies, free, { angle: 0, rate: 0 }, c.seconds);
      expect(Math.abs(now.angle - c.angle), name).toBeLessThan(1e-5);
      expect(Math.abs(now.rate - c.rate), name).toBeLessThan(1e-4);
    }
  });

  test("two loads balance when mass × distance is the same, whatever they are", () => {
    const mass = fc.double({ min: 0.01, max: 1, noNaN: true });
    fc.assert(
      fc.property(mass, mass, fc.double({ min: 0.01, max: 0.5, noNaN: true }), (a, b, d) => {
        const loads = [
          { mass: a, at: -d, below: 0.01 },
          { mass: b, at: (a * d) / b, below: 0.01 },
        ];
        return (
          Math.abs(restingTilt(loads)) < 1e-9 &&
          Math.abs(momentOf(loads[0]!, G) + momentOf(loads[1]!, G)) < 1e-12 &&
          Math.abs(centreOfGravity(loads)) < 1e-12
        );
      }),
    );
  });

  test("small swings keep the time of a pendulum with the same weight and inertia", () => {
    const rule = { mass: 0.12, at: 0, below: 0.02, spin: rodSpin(0.12, 1) };
    const inertia = 0.12 * 0.02 ** 2 + 0.01;
    const period = 2 * Math.PI * Math.sqrt(inertia / (0.12 * G * 0.02));
    const back = swing([rule], { ...free, damping: 0 }, { angle: 0.01, rate: 0 }, period);
    expect(back.angle).toBeCloseTo(0.01, 6);
    expect(back.rate).toBeCloseTo(0, 5);
  });

  test("the pegs stop it, and in time it lies still on them or at its resting tilt", () => {
    const rule = { mass: 0.12, at: 0, below: 0.02, spin: rodSpin(0.12, 1) };
    const stand = { ...free, stop: 0.17, bounce: 0.2 };
    const over = swing(
      [rule, { mass: 0.1, at: 0.2, below: 0.01 }],
      stand,
      { angle: 0, rate: 0 },
      9,
    );
    expect(over.angle).toBeCloseTo(0.17, 6);
    const near = [rule, { mass: 0.01, at: 0.02, below: 0.01 }];
    const still = swing(near, stand, { angle: 0, rate: 0 }, 60);
    expect(still.angle).toBeCloseTo(restingTilt(near), 6);
    expect(still.rate).toBeCloseTo(0, 6);
  });

  test("a beam that would tip right over is refused", () => {
    expect(() => restingTilt([{ mass: 0.1, at: 0, below: -0.01 }])).toThrow(RangeError);
    expect(() => centreOfGravity([])).toThrow(RangeError);
  });
});
