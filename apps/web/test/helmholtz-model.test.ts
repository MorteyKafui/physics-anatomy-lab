import { describe, expect, test } from "bun:test";
import { helmholtz } from "@pa/physics";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { happensOf } from "../src/app/simulations/helmholtz-resonator/happens";
import {
  f0Of,
  INITIAL,
  noteCurve,
  onDial,
  readingsOf,
  SINGING,
  TEMPERATURE,
  WATER,
} from "../src/app/simulations/helmholtz-resonator/model";
import { FLASK_PUZZLES } from "../src/app/simulations/helmholtz-resonator/puzzles";

// The singing flask's readings are the Helmholtz model's (AGENTS.md rule 1).
const FLASK = helmholtz.ROUND_BOTTOM_FLASK;
const f0 = (water: number, temperatureC = 28) =>
  helmholtz.resonantFrequency(FLASK, { waterVolume: water * 1e-6, temperatureC })!;

describe("the singing flask's model", () => {
  test("opens with 150 cm³ of water, the generator a little below the flask's note", () => {
    expect(INITIAL.water).toBe(150);
    expect(INITIAL.temperature).toBe(28);
    expect(INITIAL.frequency).toBe(onDial(f0(150) * 0.92));
    const r = readingsOf(INITIAL);
    expect(r.f0).toBe(f0(150));
    expect(r.side).toBe(-1);
  });

  test("on the flask's note it sings; above it, it does not", () => {
    expect(readingsOf({ ...INITIAL, frequency: onDial(f0Of(INITIAL)) }).side).toBe(0);
    expect(readingsOf({ ...INITIAL, frequency: 300 }).side).toBe(1);
  });

  test("a quarter of the air doubles the note: 150 cm³ to 450 cm³ of water", () => {
    expect(f0(450) / f0(150)).toBeCloseTo(2, 6);
    expect(readingsOf({ ...INITIAL, water: 450 }).air * 1e6).toBeCloseTo(100, 6);
  });

  test("the curve is f₀ against the air left, over every pour the flask takes", () => {
    const curve = noteCurve(INITIAL);
    expect(curve.length).toBe(WATER.max / 5 + 1);
    for (const [v, f] of curve) expect(f).toBeCloseTo(f0(FLASK.bulbVolume * 1e6 - v), 6);
    // Less air, a higher note.
    expect(curve[0]![1]).toBeGreaterThan(curve.at(-1)![1]);
  });

  test("warmer air raises the note", () => {
    expect(readingsOf({ ...INITIAL, temperature: 38 }).f0).toBeGreaterThan(readingsOf(INITIAL).f0);
  });
});

/** Works a printed sum out again. */
const work = (sum: string) =>
  Number(
    new Function(
      `return ${sum
        .replace(/2π/g, "(2 * Math.PI)")
        .replace(/²/g, "**2")
        .replace(/√/g, "Math.sqrt")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")}`,
    )(),
  );

describe("what happens", () => {
  test("the note comes out the same from the flask's sizes and as a weight on a spring", () => {
    let sums = 0;
    for (const water of [WATER.min, 95, 150, 300, WATER.max])
      for (const temperature of [TEMPERATURE.min, 20, 28, TEMPERATURE.max])
        for (const frequency of [100, onDial(f0(water, temperature)), 600]) {
          const s = { water, temperature, frequency };
          const h = happensOf(s);
          expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|e-|\{[a-z]|hz\./);
          for (const f of h.formulas) {
            const [, sum, answer] = f.worked.split(" = ") as [string, string, string];
            const digits = answer.split(" ")[0]!;
            const said = Number(digits);
            const places = digits.split(".")[1]?.length ?? 0;
            // Four figures of each answer, or a tenth of a hertz.
            expect(Math.abs(work(sum) - said), f.worked).toBeLessThanOrEqual(
              Math.max(0.5000001 / 10 ** places, said * 5e-4),
            );
            sums++;
          }
          const [sizes, , , spring] = h.formulas.map((f) => parseFloat(f.worked.split(" = ")[2]!));
          expect(Math.abs(sizes! - f0(water, temperature))).toBeLessThan(0.25);
          expect(Math.abs(spring! - sizes!)).toBeLessThan(0.25);
        }
    expect(sums).toBe(240);
  });
});

describe("the puzzles", () => {
  test("the note it sings, found anywhere it is loud, gives the water under the cloth", () => {
    const [water] = FLASK_PUZZLES;
    if (water?.kind !== "hidden") throw new Error("the first is the covered flask");
    // The way its last hint gives, from the numbers printed in it.
    const [, V, f, , all] = /Air = (\d+) × \((\d+) ÷ your note\)²(.*)= (\d+) −/.exec(
      water.hints.at(-1)!,
    )!;
    for (const secret of water.secrets) {
      const s = water.start(secret);
      expect(s.covered).toBe(true);
      expect(readingsOf(s).side).toBe(-1);
      for (const off of [-1, 0, 1]) {
        const note = onDial(f0Of(s)) + off;
        expect(readingsOf({ ...s, frequency: note }).loudness).toBeGreaterThan(SINGING - 0.05);
        const said = Math.round(Number(all) - Number(V) * (Number(f) / note) ** 2);
        expect(isRight(said, secret, water.within), `${said} for ${secret}`).toBe(true);
      }
    }
  });

  test("more water, a higher note", () => {
    const pour = FLASK_PUZZLES[1];
    if (pour?.kind !== "guess") throw new Error("the second is a guess");
    expect(f0Of(pour.to)).toBeGreaterThan(f0Of(pour.from) * 1.5);
  });
});
