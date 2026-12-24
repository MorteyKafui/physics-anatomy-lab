import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import fixture from "../../../validation/fixtures/ripple.json";
import {
  bendAtEdge,
  longWaveSpeed,
  speedWithoutSkin,
  tankWaves,
  wallAt,
  waterWave,
  type Tank,
} from "../src";
import { bessel } from "../src/ripple";

const BAR = { kind: "bar", x: -0.155 } as const;
const near = (a: number, b: number, share: number, name = "") =>
  expect(Math.abs(a / b - 1), `${name}: ${a} for ${b}`).toBeLessThan(share);
const heightsAt = (tank: Tank, places: readonly (readonly number[])[], exact = true) => {
  const { at } = tankWaves(tank, exact);
  const out = new Float64Array(2);
  return places.map(([x, y]) => {
    at(x!, y!, out);
    return [out[0]!, out[1]!] as const;
  });
};

describe("waves on water", () => {
  test("are as long and as fast as the water column integrated from the floor makes them", () => {
    expect(fixture.waves).toHaveLength(20);
    for (const w of fixture.waves) {
      const own = waterWave(w.frequency, w.depth);
      const name = JSON.stringify(w);
      near(own.k, w.k, 1e-5, name);
      near(own.speed, w.speed, 1e-5, name);
      near(own.group, w.group, 1e-5, name);
      near(own.fade, w.fade, 1e-5, name);
      expect(own.speed).toBeCloseTo(own.length * w.frequency, 12);
    }
  });

  test("long waves go at √(g h), whatever their frequency", () => {
    near(waterWave(0.3, 0.008).speed, longWaveSpeed(0.008), 1e-3);
    near(waterWave(0.6, 0.008).speed, longWaveSpeed(0.008), 3e-3);
  });

  test("deep water without a skin gives g/ω, and tiny ripples are the skin's", () => {
    near(speedWithoutSkin(10, 1), 9.80665 / (20 * Math.PI), 1e-9);
    const { k, speed } = waterWave(2000, 1);
    near(speed, Math.sqrt((0.0728 * k) / 998.2), 2e-3);
  });

  test("about 5 mm deep, the depth and the skin undo each other and the speed hardly changes", () => {
    const spread = (depth: number) => {
      const v = [5, 8, 11, 14, 17, 20].map((f) => waterWave(f, depth).speed);
      return Math.max(...v) / Math.min(...v) - 1;
    };
    expect(spread(0.005)).toBeLessThan(0.1);
    expect(spread(0.002)).toBeGreaterThan(0.3);
  });

  test("no water or no shaking is refused", () => {
    for (const [f, h] of [
      [0, 0.01],
      [10, 0],
      [Number.NaN, 0.01],
    ] as const)
      expect(() => waterWave(f, h)).toThrow(RangeError);
  });
});

test("the Bessel functions keep their Wronskian, and join where the two ways of working them meet", () => {
  fc.assert(
    fc.property(fc.double({ min: 1e-3, max: 400, noNaN: true }), (x) => {
      const [j0, y0, j1, y1] = bessel(x);
      return Math.abs(((j1 * y0 - j0 * y1) * Math.PI * x) / 2 - 1) < 1e-9;
    }),
  );
  // Abramowitz and Stegun, table 9.1.
  const [j0, y0, j1, y1] = bessel(2);
  expect(j0).toBeCloseTo(0.2238907791, 10);
  expect(y0).toBeCloseTo(0.5103756726, 10);
  expect(j1).toBeCloseTo(0.5767248078, 10);
  expect(y1).toBeCloseTo(-0.1070324315, 10);
  const [below, above] = [bessel(12 - 1e-9), bessel(12 + 1e-9)];
  below.forEach((v, i) => expect(v).toBeCloseTo(above[i]!, 8));
});

describe("round a barrier or a wall", () => {
  test("the water stands where Mathieu functions and panels say", () => {
    expect(fixture.tanks).toHaveLength(30);
    for (const c of fixture.tanks) {
      const own = heightsAt({ ...(c as unknown as Tank), fadeless: true }, c.places);
      own.forEach(([re, im], i) => {
        const [r, m] = c.heights[i]!;
        const name = `${c.frequency} ${JSON.stringify(c.thing)} ${JSON.stringify(c.places[i])}`;
        expect(Math.hypot(re - r!, im - m!), name).toBeLessThan(4e-4);
      });
    }
  });

  test("a picture is the same as asking place by place", () => {
    const rows = { x0: -0.17, y0: -0.11, apart: 0.0123, across: 27, rows: 18 };
    const thing = {
      gaps: [
        { from: -0.03, to: -0.02 },
        { from: 0.02, to: 0.03 },
      ],
      kind: "barrier",
      x: -0.03,
    } as const;
    const wall = { kind: "wall", middle: [0.08, 0], half: 0.06, faces: 2.8, bend: 6 } as const;
    for (const t of [thing, wall, undefined]) {
      const tank: Tank = { frequency: 14, depth: 0.008, from: BAR, ...(t && { thing: t }) };
      const { re, im } = tankWaves(tank).fill(rows);
      const places = Array.from(re, (_, i) => [
        rows.x0 + (i % rows.across) * rows.apart,
        rows.y0 + Math.floor(i / rows.across) * rows.apart,
      ]);
      // A picture looks its rings up in a table, which is coarsest right beside the wall.
      heightsAt(tank, places).forEach(([r, m], i) =>
        expect(Math.hypot(re[i]! - r, im[i]! - m), String(places[i])).toBeLessThan(1e-2),
      );
    }
  });

  test("what goes through a gap carries as much as the wave takes from what it meets there", () => {
    // Far off, the ring that leaves holds the power that went in: the flux through the gap itself.
    const [half, x, frequency] = [0.01, -0.03, 12];
    const tank: Tank = {
      frequency,
      depth: 0.008,
      from: BAR,
      fadeless: true,
      thing: { kind: "barrier", x, gaps: [{ from: -half, to: half }] },
    };
    const { k } = waterWave(frequency, 0.008);
    const { at } = tankWaves(tank, true);
    const [a, b] = [new Float64Array(2), new Float64Array(2)];
    // Im(φ* ∂φ/∂n), across half a circle and across a line just beyond the gap.
    const flux = (px: number, py: number, nx: number, ny: number) => {
      const d = 1e-5;
      at(px - nx * d, py - ny * d, a);
      at(px + nx * d, py + ny * d, b);
      const [re, im] = [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2];
      return (re * (b[1]! - a[1]!) - im * (b[0]! - a[0]!)) / (2 * d);
    };
    const round = (r: number) => {
      let sum = 0;
      for (let i = 0; i < 400; i++) {
        const t = ((i + 0.5) / 400 - 0.5) * Math.PI;
        sum += flux(x + r * Math.cos(t), r * Math.sin(t), Math.cos(t), Math.sin(t));
      }
      return (sum * r * Math.PI) / 400;
    };
    const near1 = round(0.02);
    near(round(0.2), near1, 1e-3);
    // A gap about as wide as the waves are long lets through about what falls on it.
    expect(near1 / (k * 2 * half)).toBeGreaterThan(0.7);
    expect(near1 / (k * 2 * half)).toBeLessThan(1.3);
  });

  test("a narrow gap sends rings that are as high all round; a wide one, a beam with a shadow", () => {
    const beside = (half: number) => {
      const tank: Tank = {
        frequency: 15,
        depth: 0.008,
        from: BAR,
        fadeless: true,
        thing: { kind: "barrier", x: 0, gaps: [{ from: -half, to: half }] },
      };
      const [ahead, aside] = heightsAt(tank, [
        [0.15, 0],
        [0.15 * Math.cos(1), 0.15 * Math.sin(1)],
      ]).map(([r, m]) => Math.hypot(r, m)) as [number, number];
      return aside / ahead;
    };
    expect(beside(0.002)).toBeGreaterThan(0.85);
    expect(beside(0.04)).toBeLessThan(0.2);
  });

  test("a long flat wall sends straight waves back at the angle they came in", () => {
    // Before its middle there are the two waves: the coming one, and one turned by twice the angle.
    const angle = 0.35;
    const wall = {
      kind: "wall",
      middle: [0.1, 0],
      half: 0.2,
      faces: Math.PI - angle,
      bend: 0,
    } as const;
    const tank: Tank = { frequency: 18, depth: 0.008, from: BAR, thing: wall, fadeless: true };
    const { k } = waterWave(18, 0.008);
    const way = Math.PI - 2 * angle;
    for (const [x, y] of [
      [0.05, 0.01],
      [0.06, 0.02],
    ] as const) {
      const [[re, im]] = heightsAt(tank, [[x, y]]) as [readonly [number, number]];
      const start = k * (0.1 + 0.155);
      const back = start + k * ((x - 0.1) * Math.cos(way) + y * Math.sin(way));
      const comes = k * (x + 0.155);
      // The wall's two ends send weak rings of their own.
      expect(Math.abs(re - Math.cos(comes) - Math.cos(back))).toBeLessThan(0.15);
      expect(Math.abs(im - Math.sin(comes) - Math.sin(back))).toBeLessThan(0.15);
    }
  });

  test("a hollow wall gathers straight waves half its radius away, and a bulging one does not", () => {
    const highest = (bend: number) => {
      const tank: Tank = {
        frequency: 20,
        depth: 0.008,
        from: BAR,
        thing: { kind: "wall", middle: [0.1, 0], half: 0.06, faces: Math.PI, bend },
      };
      const places = Array.from({ length: 120 }, (_, i) => [0.095 - i * 0.001, 0]);
      const sizes = heightsAt(tank, places).map(([r, m]) => Math.hypot(r, m));
      const most = Math.max(...sizes);
      return { from: 0.1 - places[sizes.indexOf(most)]![0]!, most };
    };
    const hollow = highest(1 / 0.16);
    expect(Math.abs(hollow.from - 0.08)).toBeLessThan(0.012);
    expect(hollow.most).toBeGreaterThan(2.5);
    expect(highest(-1 / 0.16).most).toBeLessThan(2);
  });

  test("the wall is an arc of its own length, and faces its centre", () => {
    const wall = { kind: "wall", middle: [0.1, 0.02], half: 0.05, faces: 2.6, bend: 8 } as const;
    const centre = [0.1 + Math.cos(2.6) / 8, 0.02 + Math.sin(2.6) / 8];
    for (const p of [-1, -0.4, 0, 0.7, 1]) {
      const { at, faces } = wallAt(wall, p);
      expect(Math.hypot(at[0] - centre[0]!, at[1] - centre[1]!)).toBeCloseTo(1 / 8, 12);
      expect(faces[0]).toBeCloseTo((centre[0]! - at[0]) * 8, 12);
      expect(faces[1]).toBeCloseTo((centre[1]! - at[1]) * 8, 12);
    }
  });
});

describe("two dippers", () => {
  test("cancel where one is half a wave further off, and add where it is a whole one", () => {
    const { length } = waterWave(12, 0.008);
    const at = [
      [-0.15, 0.03],
      [-0.15, -0.03],
    ] as const;
    const tank = { frequency: 12, depth: 0.008, fadeless: true } as const;
    const both = tankWaves({ ...tank, from: { kind: "dippers", at } }, true).at;
    const one = tankWaves({ ...tank, from: { kind: "dippers", at: [at[0]] } }, true).at;
    const [a, b] = [new Float64Array(2), new Float64Array(2)];
    const at15 = (waves: number) => {
      let [low, high] = [0, 0.4];
      const extra = (y: number) => Math.hypot(0.3, y + 0.03) - Math.hypot(0.3, y - 0.03);
      for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2;
        if (extra(mid) < waves * length) low = mid;
        else high = mid;
      }
      both(0.15, low, a);
      one(0.15, low, b);
      return Math.hypot(a[0]!, a[1]!) / Math.hypot(b[0]!, b[1]!);
    };
    expect(at15(0.5)).toBeLessThan(0.05);
    expect(at15(1)).toBeGreaterThan(1.9);
  });
});

describe("the edge of shallower water", () => {
  test("bends waves, and shares them, as both sides matched say", () => {
    expect(fixture.edges).toHaveLength(18);
    for (const e of fixture.edges) {
      const b = bendAtEdge(
        waterWave(e.frequency, e.depth),
        waterWave(e.frequency, e.shallow),
        e.angle,
      );
      const name = JSON.stringify(e);
      expect(Math.abs(b.out - e.out), name).toBeLessThan(1e-5);
      expect(Math.abs(b.on - e.on), name).toBeLessThan(1e-5);
      expect(Math.abs(b.back - e.back), name).toBeLessThan(1e-5);
    }
  });

  test("the sines are as the speeds, and nothing happens where it is no shallower", () => {
    const [deep, shallow] = [waterWave(10, 0.008), waterWave(10, 0.002)];
    const b = bendAtEdge(deep, shallow, 0.7);
    near(Math.sin(b.out) / Math.sin(b.in), shallow.speed / deep.speed, 1e-9);
    const same = bendAtEdge(deep, deep, 0.7);
    expect(same.out).toBeCloseTo(0.7, 12);
    expect(same.back).toBeCloseTo(0, 12);
    // From shallow to deep at a slant, all of it may come back: not this tank's case.
    expect(() => bendAtEdge(shallow, deep, 1.2)).toThrow(RangeError);
  });

  test("the water has no step in it along the edge", () => {
    const thing = { kind: "shallow", depth: 0.002, through: [0, 0], angle: 0.6 } as const;
    const { at } = tankWaves({ frequency: 10, depth: 0.008, from: BAR, thing });
    const [a, b] = [new Float64Array(2), new Float64Array(2)];
    for (const side of [-0.1, -0.03, 0, 0.05, 0.1]) {
      const [x, y] = [-side * Math.sin(0.6), side * Math.cos(0.6)];
      at(x - 1e-7, y, a);
      at(x + 1e-7, y, b);
      expect(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!)).toBeLessThan(0.02);
    }
  });
});
