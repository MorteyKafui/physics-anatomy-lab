import { describe, expect, test } from "bun:test";
import { colourOf } from "@pa/apparatus/laser-and-slits";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf, SPOT_CASES, STRIPE_CASES } from "../src/app/simulations/laser-and-slits/cases";
import {
  brightnessCurve,
  DISTANCE,
  FAR,
  INITIAL,
  INITIAL_GRATING,
  isBright,
  isDark,
  PROBE,
  readingsOf,
  SPACING,
  spotsOf,
  stripeAt,
  WAVELENGTH,
  WIDTH,
  type SlitsState,
} from "../src/app/simulations/laser-and-slits/model";
import { SLITS_PUZZLES } from "../src/app/simulations/laser-and-slits/puzzles";
import { SLITS_WALK } from "../src/app/simulations/laser-and-slits/walk";

describe("the laser and slits' numbers", () => {
  test("red light, slits 0.20 mm apart, 60 cm away: stripes 1.95 mm apart", () => {
    expect(readingsOf(INITIAL).fringe).toBeCloseTo(1.95, 10);
    expect(readingsOf({ ...INITIAL, distance: 80 }).fringe).toBeCloseTo(2.6, 10);
  });

  test("dark where the paths differ by half a wavelength, bright at a whole one", () => {
    const dark = { ...INITIAL, probe: 1 };
    expect(readingsOf(dark).waves).toBeCloseTo(0.513, 3);
    expect(isDark(dark)).toBe(true);
    expect(isBright(dark)).toBe(false);
    const bright = { ...INITIAL, probe: 2 };
    expect(isBright(bright)).toBe(true);
    expect(isDark(bright)).toBe(false);
    // The bright middle is not something found: it is where the meter starts.
    expect(isBright(INITIAL)).toBe(false);
  });

  test("one slit, or no laser, has no dark or bright stripe to find", () => {
    for (let probe = PROBE.min; probe <= PROBE.max; probe += 0.5) {
      expect(isDark({ ...INITIAL, probe, count: 1 })).toBe(false);
      expect(isBright({ ...INITIAL, probe, count: 1 })).toBe(false);
      expect(readingsOf({ ...INITIAL, probe, on: false }).level).toBe(0);
    }
    expect(readingsOf({ ...INITIAL, count: 1 }).fringe).toBeUndefined();
  });

  test("the first dark stripe can be reached with the meter's own steps, whatever the set-up", () => {
    for (const wavelength of [WAVELENGTH.min, 532, WAVELENGTH.max])
      for (const spacing of [SPACING.min, 0.2, SPACING.max])
        for (const distance of [DISTANCE.min, 60, DISTANCE.max]) {
          const s = { ...INITIAL, wavelength, spacing, distance };
          const half = readingsOf(s).fringe! / 2;
          const near = [0, 1, 2].flatMap((n) => {
            const at = Math.floor(((2 * n + 1) * half) / PROBE.step) * PROBE.step;
            return [at, at + PROBE.step];
          });
          expect(
            near.some((probe) => isDark({ ...s, probe })),
            JSON.stringify(s),
          ).toBe(true);
        }
  });

  test("the graph is the same from side to side, and never brighter than the middle", () => {
    const curve = brightnessCurve(INITIAL);
    expect(curve[0]![0]).toBe(PROBE.min);
    expect(curve.at(-1)![0]).toBe(PROBE.max);
    for (const [i, [, v]] of curve.entries()) {
      expect(v).toBeLessThanOrEqual(1);
      expect(v).toBeCloseTo(curve[curve.length - 1 - i]![1], 10);
    }
  });

  test("the formula breaks for a fine grating, never for the slits on the bench", () => {
    const edge = survey(SLITS_WALK, INITIAL).stretches[0]!;
    expect(edge.holds).toBe(true);
    expect(edge.to).toBeGreaterThan(200);
    expect(edge.to).toBeLessThan(260);
    const fine = judge(SLITS_WALK, INITIAL, 600);
    expect(fine.formula).toBeCloseTo(234, 6);
    expect(fine.full).toBeCloseTo(254, 0);
    expect(fine.matters.map((e) => e.id)).toEqual(["angle"]);
    expect(fine.safe.map((e) => e.id)).toEqual(["air"]);
  });

  test("each laser is drawn in its own colour", () => {
    const strongest = (nm: number) => {
      const c = colourOf(nm * 1e-9);
      return c.indexOf(Math.max(...c));
    };
    expect([650, 532, 450].map(strongest)).toEqual([0, 1, 2]);
    const [r, , b] = colourOf(405e-9);
    expect(b).toBe(1);
    expect(r).toBeGreaterThan(0.1);
  });
});

describe("the grating", () => {
  test("its first spot is where d sin θ = λ, and the meter finds it there", () => {
    for (const lines of [100, 300, 600])
      for (const wavelength of [405, 532, 650]) {
        const s = { ...INITIAL_GRATING, lines, wavelength, distance: 40 };
        const y = stripeAt(s, 1)!;
        const sine = (lines * wavelength) / 1e6;
        expect(y).toBeCloseTo((400 * sine) / Math.sqrt(1 - sine * sine), 6);
        const there = { ...s, far: Math.round(y) };
        expect(isBright(there), `${lines} ${wavelength}`).toBe(true);
        expect(readingsOf(there).level).toBeGreaterThan(0.4);
        expect(isBright({ ...s, far: Math.round(y / 2) })).toBe(false);
        expect(readingsOf({ ...s, far: Math.round(y / 2) }).level).toBeLessThan(1e-6);
      }
    expect(spotsOf({ ...INITIAL_GRATING, lines: 600 })).toBe(2);
    expect(isBright(INITIAL_GRATING)).toBe(false);
  });

  test("its graph finds every spot that lands on the screen", () => {
    const curve = brightnessCurve(INITIAL_GRATING);
    expect([curve[0]![0], curve.at(-1)![0]]).toEqual([FAR.min, FAR.max]);
    const tops = curve.filter(
      ([, v], i) => v > 0.05 && v >= (curve[i - 1]?.[1] ?? 0) && v > (curve[i + 1]?.[1] ?? 0),
    );
    // Two on each side and the middle: the third is dark, where one gap sends nothing.
    expect(tops.length).toBe(5);
  });
});

/** Works a printed sum out again. */
const work = (sum: string) =>
  Number(
    new Function(
      `return ${sum
        .replace(/10⁶/g, "1e6")
        .replace(/²/g, "**2")
        .replace(/√/g, "Math.sqrt")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")}`,
    )(),
  );

describe("what happens, and the stripes by number", () => {
  const setups: SlitsState[] = [WAVELENGTH.min, 532, 650, WAVELENGTH.max].flatMap((wavelength) =>
    [DISTANCE.min, 60, DISTANCE.max].flatMap((distance) => [
      ...[1, 2, 3, 5].flatMap((count) =>
        [SPACING.min, 0.17, SPACING.max].flatMap((spacing) =>
          [WIDTH.min, 0.04, WIDTH.max].flatMap((width) =>
            [0, 0.7, -3.2, PROBE.max].map((probe) => ({
              ...INITIAL,
              wavelength,
              distance,
              count,
              spacing,
              width,
              probe,
            })),
          ),
        ),
      ),
      ...[100, 230, 600].flatMap((lines) =>
        [0, 39, -120, FAR.max].map((far) => ({
          ...INITIAL_GRATING,
          wavelength,
          distance,
          lines,
          far,
        })),
      ),
    ]),
  );

  test("every printed sum comes to what is printed after it, and to the readings", () => {
    let sums = 0;
    for (const s of setups) {
      const h = happensOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]|ls\./);
      const r = readingsOf(s);
      for (const f of h.formulas) {
        const parts = f.worked.split(" = ");
        const [sum, answer] = [parts.at(-2)!, parts.at(-1)!];
        const digits = answer.split(" ")[0]!;
        const said = Number(digits);
        const places = digits.split(".")[1]?.length ?? 0;
        expect(Math.abs(work(sum) - said), f.worked).toBeLessThanOrEqual(0.5000001 / 10 ** places);
        const near = (v: number, by: number) =>
          expect(Math.abs(said - v), `${f.worked} is ${v}`).toBeLessThan(by);
        if (f.formula.startsWith("Δy")) near(r.fringe!, 0.006);
        if (f.formula.startsWith("y = λ")) near(r.envelope, 0.006);
        if (f.formula.startsWith("extra")) near(r.path, 0.06);
        if (f.formula.startsWith("n =")) near(r.waves, 0.006);
        if (f.formula.startsWith("y = D"))
          near(stripeAt(s, Number(h.rows.find((x) => x.id === "order")!.value))!, 1.2);
        sums++;
      }
    }
    expect(sums).toBeGreaterThan(1000);
  });

  test("a stripe's button goes to it, and says so when it is off the screen or missing", () => {
    for (const s of setups)
      for (const cases of [s.slide === "slits" ? STRIPE_CASES : SPOT_CASES])
        for (const o of cases.options) {
          const to = o.set(s);
          const name = `${o.id} ${JSON.stringify(s)}`;
          if (to === s) expect(cases.note!(s), name).not.toBe("");
          else {
            expect(cases.now(to), name).toBe(o.id);
            if (o.id.startsWith("dark")) expect(readingsOf(to).level, name).toBeLessThan(0.1);
          }
        }
    // Slits half as wide as they are far apart lose the second stripe.
    expect(STRIPE_CASES.note!({ ...INITIAL, spacing: 0.1, width: 0.05, distance: 40 })).toContain(
      "2 is missing",
    );
    expect(STRIPE_CASES.note!(INITIAL)).toBe("");
  });
});

describe("the puzzles", () => {
  test("the stripes, measured to a tenth of a millimetre, give the laser's wavelength", () => {
    const [colour] = SLITS_PUZZLES;
    if (colour?.kind !== "hidden") throw new Error("the first is the hidden laser");
    for (const secret of colour.secrets) {
      const s = colour.start(secret);
      // The third stripe from the middle, read to the meter's own step.
      const y = Number(stripeAt(s, 3)!.toFixed(1));
      expect(readingsOf({ ...s, probe: y }).level).toBeGreaterThan(0.1);
      const nm = Math.round(((y / 3) * s.spacing * 1e6) / (s.distance * 10));
      expect(isRight(nm, secret, colour.within), `${nm} for ${secret}`).toBe(true);
    }
  });

  test("narrower slits leave the stripes where they are and light more of them", () => {
    const narrower = SLITS_PUZZLES[1];
    if (narrower?.kind !== "guess") throw new Error("the second is a guess");
    const [from, to] = [readingsOf(narrower.from), readingsOf(narrower.to)];
    expect(to.fringe).toBe(from.fringe);
    expect(to.envelope / from.envelope).toBeCloseTo(3, 9);
  });
});
