import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/electric-field/happens";
import {
  aloneAt,
  alongRow,
  apart,
  CASE_IDS,
  caseOf,
  CASES,
  chargeMarks,
  EDGE,
  fieldOf,
  formulaAt,
  INITIAL,
  levelOf,
  linesOf,
  moved,
  NEAREST,
  PLATES_INITIAL,
  probed,
  pushes,
  pushOf,
  RADIUS,
  settled,
  size,
  standing,
  strengthText,
  withApart,
  withCharge,
  type FieldState,
} from "../src/app/simulations/electric-field/model";
import { FIELD_PUZZLES } from "../src/app/simulations/electric-field/puzzles";
import { ELECTRIC_FIELD } from "../src/app/simulations/electric-field/sim";

const at = (id: (typeof CASE_IDS)[number]): FieldState => settled({ ...INITIAL, ...CASES[id] });
const clear = (s: FieldState) => {
  const balls = standing(s);
  for (const [i, a] of balls.entries()) {
    expect(Math.max(Math.abs(a.x), Math.abs(a.y))).toBeLessThanOrEqual(EDGE);
    expect(Math.hypot(a.x - s.probe.x, a.y - s.probe.y)).toBeGreaterThan(RADIUS);
    for (const b of balls.slice(i + 1))
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(
        (s.count > 2 ? NEAREST.three : NEAREST.two) - 0.03,
      );
  }
};
/** The numbers in a path. */
const spots = (path: string) =>
  [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(
    (m) => [Number(m[1]), -Number(m[2])] as const,
  );

describe("what stands on the bench", () => {
  test("wherever a sphere is dragged, nothing touches and nothing leaves the paper", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const id of CASE_IDS) {
      let s = at(id);
      for (let i = 0; i < 150; i += 1) {
        const what = i % 3 === 0 ? "probe" : Math.floor(random() * s.count);
        s = moved(s, what, random() * 44 - 22, random() * 44 - 22);
        clear(s);
      }
      for (const d of [4.5, 6, 13, 24]) {
        s = withApart(at(id), d);
        clear(s);
        if (s.count === 2) expect(apart(s)).toBeCloseTo(d, 1);
      }
    }
  });

  test("the probe goes round a plate, not through it, and a link brings back the same set-up", () => {
    const s = moved(PLATES_INITIAL, "probe", 5, 0);
    expect(Math.abs(Math.abs(s.probe.x) - 5)).toBeCloseTo(0.5, 6);
    for (const state of [...CASE_IDS.map(at), s, withApart(at("unequal"), 4.5)]) {
      const link = new URLSearchParams(ELECTRIC_FIELD.encode(state)).toString();
      expect(ELECTRIC_FIELD.same(ELECTRIC_FIELD.decode(link, INITIAL), state)).toBe(true);
    }
  });

  test("an arrangement keeps its name when it is moved about", () => {
    for (const id of CASE_IDS) {
      expect(caseOf(at(id))).toBe(id);
      expect(caseOf(moved(at(id), 0, -12, 3))).toBe(id);
    }
  });
});

describe("the field", () => {
  test("round one sphere is the formula's, a quarter from twice as far", () => {
    const near = size(probed(INITIAL));
    expect(near).toBeCloseTo(size(formulaAt(INITIAL)), 6);
    const far = moved(INITIAL, "probe", 12, 0);
    expect(size(probed(far)) / near).toBeCloseTo(0.25, 6);
  });

  test("two charges alike cancel halfway; opposite ones have 0 V there and a strong field", () => {
    const alike = moved(at("alike"), "probe", 0, 0);
    expect(size(probed(alike))).toBeLessThan(1e-3 * size(aloneAt(alike, 0)));
    const opposite = moved(at("opposite"), "probe", 0, 0);
    expect(Math.abs(probed(opposite).v)).toBeLessThan(1e-6);
    expect(size(probed(opposite))).toBeGreaterThan(20_000);
  });

  test("the pushes on two spheres are equal and opposite, and a large and a small one alike can pull", () => {
    const [a, b] = pushes(at("unequal"));
    expect(a!.fx).toBeCloseTo(-b!.fx, 12);
    expect(pushOf(at("unequal")).full).toBeGreaterThan(0);
    expect(pushOf(withApart(at("unequal"), 4.5)).full).toBeLessThan(0);
  });

  test("between the plates is V ÷ d, and past the edge is not", () => {
    expect(size(probed(PLATES_INITIAL)) / 20_000).toBeCloseTo(1, 1);
    const out = moved(PLATES_INITIAL, "probe", 0, 15);
    expect(size(probed(out))).toBeLessThan(8000);
  });
});

describe("what is drawn", () => {
  test("lines begin on metal or leave the map, and there are more for more charge", () => {
    const count = (s: FieldState) => (linesOf(s).lines.match(/M/g) ?? []).length;
    expect(count(INITIAL)).toBe(8);
    expect(count(withCharge(INITIAL, 0, 10))).toBe(16);
    expect(count(withCharge(INITIAL, 0, 0))).toBe(0);
    for (const s of [...CASE_IDS.map(at), PLATES_INITIAL])
      for (const one of linesOf(s).lines.split("M").slice(1)) {
        const line = spots(`M${one}`);
        const ends = [line[0]!, line.at(-1)!];
        const metal = ([x, y]: readonly [number, number]) =>
          s.look === "plates"
            ? Math.abs(Math.abs(x) - s.gap / 2) < 0.05 && Math.abs(y) <= 10.1
            : standing(s).some((b) => Math.abs(Math.hypot(x - b.x, y - b.y) - RADIUS) < 0.05);
        expect(metal(ends[0]!)).toBe(true);
        const [x, y] = ends[1]!;
        // It may also wander where the field is next to nothing, far outside.
        expect(metal(ends[1]!) || Math.max(Math.abs(x), Math.abs(y)) > 20).toBe(true);
      }
  });

  test("a line of equal volts has those volts all along it", () => {
    for (const s of [at("opposite"), at("three"), PLATES_INITIAL]) {
      const { v } = fieldOf(s).at(3, 5);
      const line = spots(levelOf(s, v));
      expect(line.length).toBeGreaterThan(10);
      for (const [x, y] of line) {
        // The grid is half a centimetre: close to the metal it cannot be finer than that.
        if (s.look === "spheres" && standing(s).some((b) => Math.hypot(x - b.x, y - b.y) < 3.2))
          continue;
        if (s.look === "plates" && Math.abs(Math.abs(x) - 5) < 0.6) continue;
        expect(Math.abs(fieldOf(s).at(x, y).v - v)).toBeLessThan(25);
      }
    }
  });

  test("near another charge the marks on a sphere gather to one side, and none are lost far off", () => {
    const near = chargeMarks(withApart(at("opposite"), 4.5));
    const a = withApart(at("opposite"), 4.5).balls[0];
    const own = near.filter((m) => Math.hypot(m.x - a.x, m.y - a.y) < RADIUS);
    const facing = own.filter((m) => m.x > a.x).length;
    expect(facing).toBeGreaterThan(own.length * 0.6);
    expect(chargeMarks(INITIAL).every((m) => m.plus)).toBe(true);
  });

  test("the graphs jump at the metal and are flat inside it", () => {
    const row = alongRow({ ...INITIAL, probe: { x: 6, y: 0 } });
    expect(row.filter((p) => Math.abs(p.x) < 1.99).every((p) => p.e === 0)).toBe(true);
    const inside = row.filter((p) => Math.abs(p.x) < 1.99).map((p) => p.v);
    expect(Math.max(...inside) - Math.min(...inside)).toBe(0);
  });
});

describe("words and puzzles", () => {
  const value = (text: string) =>
    Number(
      new Function(
        `return ${text
          .replace(/([\d.]+)²/g, "($1*$1)")
          .replace(/ nC/g, "")
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/−/g, "-")}`,
      )(),
    );
  test("every sum printed gives the number printed", () => {
    for (const s of [...CASE_IDS.map(at), withCharge(at("opposite"), 0, 0), PLATES_INITIAL])
      for (const f of happensOf(s).formulas) {
        const m = /^[EVF] = (.+) = (−?[\d.]+) (kV\/m|V|µN)$/.exec(f.worked);
        if (!m) {
          expect(f.worked).toBe("E = 0 kV/m");
          continue;
        }
        // With d in metres and volts, V ÷ d is in V/m; k in kN m²/C² with nC gives volts.
        const thousand = m[3] === "kV/m" && !/nC/.test(f.worked) ? 1000 : 1;
        const printed = value(m[2]!);
        expect(Math.abs(value(m[1]!) / thousand - printed), f.worked).toBeLessThanOrEqual(
          0.012 * Math.abs(printed) + (m[3] === "V" ? 1 : 0),
        );
      }
  });

  test("the unmarked charge is what the probe and the distance give", () => {
    const p = FIELD_PUZZLES.find((x) => x.id === "unmarked")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const q of p.secrets) {
      const s = p.start(q);
      const read = parseFloat(strengthText(size(probed(s))));
      expect(Math.abs((read * 64) / 90 - q)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const nowhere = FIELD_PUZZLES.find((x) => x.id === "nowhere")!;
    const closer = FIELD_PUZZLES.find((x) => x.id === "closer")!;
    if (nowhere.kind !== "guess" || closer.kind !== "guess") throw new Error("not guesses");
    expect(size(probed(nowhere.to))).toBeLessThan(0.05 * size(aloneAt(nowhere.to, 0)));
    expect(size(probed(closer.to)) / size(probed(closer.from))).toBeCloseTo(2, 0);
  });
});
