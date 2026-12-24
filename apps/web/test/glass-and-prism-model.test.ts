import { describe, expect, test } from "bun:test";
import { raysOf } from "@pa/apparatus/glass-and-prism";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  ANGLE,
  indexOf,
  INITIAL,
  LIGHTS,
  MATERIALS,
  fitted,
  ratioOf,
  readingsOf,
  ROUNDS,
  SHAPES,
  trapped,
  type GlassState,
} from "../src/app/simulations/glass-and-prism/model";
import { happensOf } from "../src/app/simulations/glass-and-prism/happens";
import { GLASS_PUZZLES } from "../src/app/simulations/glass-and-prism/puzzles";
import { GLASS_AND_PRISM } from "../src/app/simulations/glass-and-prism/sim";
import { GLASS_WALK } from "../src/app/simulations/glass-and-prism/walk";

const found = (id: string, s: GlassState) =>
  GLASS_AND_PRISM.prompts.find((p) => p.id === id)!.found(s, [INITIAL], {});
const all: GlassState[] = SHAPES.flatMap((shape) =>
  MATERIALS.flatMap((material) =>
    LIGHTS.flatMap((light) =>
      [0, 0.5, 20, 45, 62, ANGLE.max].flatMap((angle) =>
        ROUNDS.map((round) => fitted({ shape, material, light, angle, round })),
      ),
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
    for (const s of all.filter((x) => x.light !== "white" && x.angle > 0 && x.shape !== "pin")) {
      const rays = raysOf(s);
      const down = (inside: boolean) =>
        rays.find(
          (r) =>
            r.inside === inside &&
            r.turns === 0 &&
            r.along[1] < 0 &&
            r !== rays[0] &&
            r.route !== "a",
        );
      const slant = (r: { along: readonly [number, number] }) =>
        (Math.atan2(r.along[0], -r.along[1]) * 180) / Math.PI;
      const { next } = readingsOf(s);
      if (s.shape !== "half") expect(slant(down(true)!)).toBeCloseTo(next!, 8);
      else if (next === undefined) expect(down(false)).toBeUndefined();
      // Nearly level, almost none of the light gets out, and what does is too faint to draw.
      else if (down(false)) expect(slant(down(false)!)).toBeCloseTo(next, 8);
    }
  });

  test("the things to find can each be found, and are where they should be", () => {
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

  test("in water a ray bends less, and water in water is not there at all", () => {
    const wet = { ...INITIAL, round: "water" } as const;
    expect(readingsOf(wet).next!).toBeGreaterThan(readingsOf(INITIAL).next!);
    expect(readingsOf({ ...wet, shape: "half" }).critical).toBeGreaterThan(
      readingsOf({ ...INITIAL, shape: "half" }).critical + 10,
    );
    const gone = { ...wet, material: "water" } as const;
    expect(ratioOf(gone)).toBe(1);
    expect(readingsOf(gone).next).toBeCloseTo(gone.angle, 9);
    expect(readingsOf(gone).reflected).toBeCloseTo(0, 12);
    // One ray, and nothing reflected: from the lamp, in the dish, in the block, and out twice.
    expect(raysOf(gone).filter((r) => r.turns > 0)).toEqual([]);
    // Every piece of a ray starts where the one before it ended.
    for (const s of all.filter((x) => x.round === "water" && x.light !== "white"))
      for (const ray of raysOf(s))
        for (const place of [ray.from, ...(ray.to ? [ray.to] : [])])
          expect(place.every(Number.isFinite), JSON.stringify(s)).toBe(true);
  });

  test("the pin is always seen from the air, and its two lines cross where it seems to be", () => {
    expect(fitted({ ...INITIAL, shape: "pin", round: "water" }).round).toBe("air");
    for (const material of MATERIALS)
      for (const angle of [10, 40, 80]) {
        const s = { ...INITIAL, shape: "pin", material, angle } as const;
        const [left] = raysOf(s).filter((r) => !r.inside);
        const back = left!.from[0] / left!.along[0];
        const depth = -(left!.from[1] - back * left!.along[1]);
        expect(depth).toBeCloseTo(readingsOf(s).depth!, 9);
        expect(depth).toBeLessThan(64);
      }
    expect(readingsOf({ ...INITIAL, shape: "pin", angle: 0 }).depth).toBeCloseTo(64 / 1.5145, 1);
  });

  test("every sum printed gives the number printed", () => {
    let sums = 0;
    for (const s of all)
      for (const { worked } of happensOf(s).formulas) {
        const code = (text: string) =>
          new Function(
            `const S = (d) => Math.sin(d * Math.PI / 180), A = (v) => Math.asin(v) * 180 / Math.PI;
             return ${text
               .replace(/sin⁻¹\(/g, "A(")
               .replace(/sin ([\d.]+)°/g, "S($1)")
               .replaceAll("×", "*")
               .replaceAll("÷", "/")}`,
          )() as number;
        const parts = worked.replace(/^(sin r|c) = /, "").split(", ");
        const [sum, said] = parts[0]!.split(" = ") as [string, string];
        const places = /\.(\d+)/.exec(said)?.[1]!.length ?? 0;
        expect(Math.abs(code(sum) - Number.parseFloat(said)), worked).toBeLessThanOrEqual(
          0.5 * 10 ** -Math.min(places, said.includes("°") ? 1 : 4) + 1e-9,
        );
        const next = /so r = ([\d.]+)°/.exec(parts[1] ?? "")?.[1];
        // The answer is the reading, but for the last figure of what was printed on the way.
        if (next) expect(Math.abs(Number(next) - readingsOf(s).next!), worked).toBeLessThan(0.4);
        else if (parts[1]) expect(readingsOf(s).next, worked).toBeUndefined();
        sums++;
      }
    expect(sums).toBeGreaterThan(500);
  });

  test("the unmarked block is named from two angles read to a tenth, in any light", () => {
    const [p] = GLASS_PUZZLES;
    if (p?.kind !== "hidden") throw new Error("it is hidden");
    expect(new Set(p.secrets).size).toBe(MATERIALS.length);
    for (const secret of p.secrets)
      for (const light of [650, 532, 450] as const) {
        const s = { ...p.start(secret), light, angle: 60 };
        const r = Number(readingsOf(s).next!.toFixed(1));
        const n = Math.sin(Math.PI / 3) / Math.sin((r * Math.PI) / 180);
        expect(Math.abs(n - p.answer(s))).toBeLessThanOrEqual(p.within);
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
