import { describe, expect, test } from "bun:test";
import { raysOf } from "@pa/apparatus/glass-and-prism";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  ANGLE,
  indexOf,
  INITIAL,
  LIGHTS,
  MATERIALS,
  readingsOf,
  SHAPES,
  trapped,
  type GlassState,
} from "../src/app/simulations/glass-and-prism/model";
import { GLASS_AND_PRISM } from "../src/app/simulations/glass-and-prism/sim";
import { GLASS_WALK } from "../src/app/simulations/glass-and-prism/walk";

const found = (id: string, s: GlassState) =>
  GLASS_AND_PRISM.prompts.find((p) => p.id === id)!.found(s, [INITIAL], {});
const all: GlassState[] = SHAPES.flatMap((shape) =>
  MATERIALS.flatMap((material) =>
    LIGHTS.flatMap((light) =>
      [0, 0.5, 20, 45, 62, ANGLE.max].map((angle) => ({ shape, material, light, angle })),
    ),
  ),
);

describe("the glass's numbers", () => {
  test("red light at 40° goes on at 25.1° in ordinary glass", () => {
    const n = indexOf(INITIAL);
    expect(n).toBeCloseTo(1.5145, 3);
    expect(readingsOf(INITIAL).next).toBeCloseTo(
      (Math.asin(Math.sin((40 * Math.PI) / 180) / n) * 180) / Math.PI,
      10,
    );
  });

  test("whatever is on the paper, nothing reads NaN and its link brings it back", () => {
    for (const s of all) {
      const words = [
        GLASS_AND_PRISM.watch(s).value,
        GLASS_AND_PRISM.readout(s),
        ...GLASS_AND_PRISM.readings(s).map((r) => r.value),
        ...GLASS_AND_PRISM.graphs.flatMap((g) => [g.label(s), g.caption(s)]),
      ];
      for (const w of words) expect(w, JSON.stringify(s)).not.toMatch(/NaN|undefined|Infinity/);
      const link = new URLSearchParams(GLASS_AND_PRISM.encode(s)).toString();
      expect(GLASS_AND_PRISM.same(GLASS_AND_PRISM.decode(link, INITIAL), s)).toBe(true);
    }
  });

  test("the rays drawn go where the readings say", () => {
    for (const s of all.filter((x) => x.light !== "white" && x.angle > 0)) {
      const rays = raysOf(s);
      const down = (inside: boolean) =>
        rays.find((r) => r.inside === inside && r.turns === 0 && r.along[1] < 0 && r !== rays[0]);
      const slant = (r: { along: readonly [number, number] }) =>
        (Math.atan2(r.along[0], -r.along[1]) * 180) / Math.PI;
      const { next } = readingsOf(s);
      if (s.shape !== "half") expect(slant(down(true)!)).toBeCloseTo(next!, 8);
      else if (next === undefined) expect(down(false)).toBeUndefined();
      // Nearly level, almost none of the light gets out, and what does is too faint to draw.
      else if (down(false)) expect(slant(down(false)!)).toBeCloseTo(next, 8);
    }
  });

  test("the five things to find can each be found, and are where they should be", () => {
    expect(found("straight", { ...INITIAL, angle: 0 })).toBe(true);
    expect(found("aside", INITIAL)).toBe(false);
    expect(found("aside", { ...INITIAL, angle: 60 })).toBe(true);
    const half = { ...INITIAL, shape: "half" } as const;
    expect(found("trapped", { ...half, angle: 41 })).toBe(false);
    expect(found("trapped", { ...half, angle: 42 })).toBe(true);
    expect(found("colours", { ...INITIAL, shape: "prism", light: "white", angle: 50 })).toBe(true);
    expect(found("colours", { ...INITIAL, shape: "prism", angle: 50 })).toBe(false);
    for (const material of MATERIALS)
      for (const light of LIGHTS) {
        const s = { ...INITIAL, shape: "prism", material, light } as const;
        const angles = Array.from({ length: 171 }, (_, i) => i / 2);
        expect(angles.some((angle) => found("least", { ...s, angle }))).toBe(true);
        expect(angles.some((angle) => trapped({ ...half, material, light, angle }))).toBe(true);
      }
  });

  test("one index will do for yellow and red, and not for violet", () => {
    for (const material of ["crown", "acrylic", "flint"] as const) {
      const s = { ...INITIAL, material };
      const [low] = survey(GLASS_WALK, s).stretches;
      expect(low!.holds).toBe(false);
      expect(judge(GLASS_WALK, s, 590).holds).toBe(true);
      const violet = judge(GLASS_WALK, s, 410);
      expect(violet.matters.map((e) => e.id)).toEqual(["colour"]);
      expect(violet.safe.map((e) => e.id)).toEqual(["air"]);
    }
  });
});
