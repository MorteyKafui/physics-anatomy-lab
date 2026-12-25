import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/floating.json";
import { hungBlock, pinHeld } from "../src";

const { g, block, surface } = fixture;

describe("a block let down into a liquid", () => {
  test("agrees with the liquid's pressure added up over its faces", () => {
    for (const c of fixture.blocks) {
      const now = hungBlock({ ...block, density: c.density }, c.liquid, c.down, g);
      for (const key of ["depth", "weight", "upthrust", "pull"] as const)
        expect(Math.abs(now[key] - c.answer[key]), JSON.stringify(c)).toBeLessThan(1e-9);
    }
  });

  test("once it is all under, going deeper changes nothing", () => {
    const iron = { ...block, density: 7870 };
    const [just, deep] = [0.04, 0.1].map((down) => hungBlock(iron, 998, down, g));
    expect(deep!.upthrust).toBeCloseTo(just!.upthrust, 12);
    expect(deep!.upthrust).toBeCloseTo(998 * 0.0036 * 0.04 * g, 12);
  });

  test("less dense than the liquid, it floats with that share of its height under", () => {
    const pine = hungBlock({ ...block, density: 500 }, 1000, 0.1, g);
    expect(pine.floats).toBe(true);
    expect([pine.depth, pine.pull]).toEqual([0.02, 0]);
    expect(hungBlock({ ...block, density: 500 }, 1000, 0.019, g).pull).toBeGreaterThan(0);
  });
});

describe("a pin on the surface", () => {
  test("agrees with the dent integrated and the pressure on the pin's wet side", () => {
    for (const p of fixture.pins) {
      const held = pinHeld({ ...surface, radius: p.radius, contact: p.contact }, g);
      expect(Math.abs(held / p.held - 1), JSON.stringify(p)).toBeLessThan(1e-5);
    }
  });

  test("a thin steel pin is held, and a thick one is not", () => {
    const share = (radius: number) =>
      pinHeld({ ...surface, radius, contact: Math.PI / 2 }, g) / (7850 * g * Math.PI * radius ** 2);
    expect(share(0.3e-3)).toBeGreaterThan(1);
    expect(share(3e-3)).toBeLessThan(0.5);
  });
});
