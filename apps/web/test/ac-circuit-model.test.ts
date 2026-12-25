import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/ac-circuit/happens";
import {
  allOhms,
  answerOf,
  dialOf,
  HERTZ,
  hertzOf,
  INITIAL,
  lagOf,
  momentOf,
  mostCurrent,
  PARTS,
  reactanceOf,
  stepOf,
  sweep,
  tunedOf,
  type AcState,
} from "../src/app/simulations/ac-circuit/model";
import { AC_PUZZLES } from "../src/app/simulations/ac-circuit/puzzles";
import { AC_WALK } from "../src/app/simulations/ac-circuit/walk";

const tuned = (s: AcState) => ({ ...s, hertz: Math.round(tunedOf(s)) });

describe("the circuit", () => {
  test("is early below its peak, late above it and in step at it", () => {
    expect(stepOf(INITIAL)).toBe("before");
    expect(stepOf({ ...INITIAL, hertz: 400 })).toBe("after");
    expect(stepOf(tuned(INITIAL))).toBe("with");
    expect(answerOf(tuned(INITIAL)).current).toBeCloseTo(INITIAL.volts / allOhms(INITIAL), 3);
  });

  test("a part that is taken out takes nothing", () => {
    const at = (parts: AcState["parts"]) => answerOf({ ...INITIAL, parts });
    expect(at("resistor").current).toBeCloseTo(6 / 20, 12);
    expect(lagOf({ ...INITIAL, parts: "resistor" })).toBe(0);
    expect(at("coil").capacitorVolts).toBe(0);
    expect(at("capacitor").coilVolts).toBe(0);
    expect(at("coil").phase).toBeGreaterThan(0);
    expect(at("capacitor").phase).toBeLessThan(0);
  });

  test("the most current on the dial is what the graph's line comes to", () => {
    for (const parts of PARTS)
      for (const more of [{}, { ohms: 5, henries: 200, farads: 50 }, { henries: 10, farads: 1 }]) {
        const s = { ...INITIAL, parts, ...more };
        const line = Math.max(...sweep(s).map((hertz) => answerOf({ ...s, hertz }).current));
        expect(line / mostCurrent(s), JSON.stringify(s)).toBeGreaterThan(0.999);
        expect(line / mostCurrent(s)).toBeLessThan(1.001);
      }
  });

  test("the waves peak at √2 times what the meters read", () => {
    const run = Array.from({ length: 1000 }, (_, i) => momentOf(INITIAL, i / 100));
    const a = answerOf(INITIAL);
    expect(Math.max(...run.map((m) => m.supply)) / INITIAL.volts).toBeCloseTo(Math.SQRT2, 4);
    expect(Math.max(...run.map((m) => m.capacitor)) / a.capacitorVolts).toBeCloseTo(Math.SQRT2, 3);
  });

  test("the dial goes from one end of the range to the other and back", () => {
    expect([dialOf(HERTZ.min), dialOf(HERTZ.max)]).toEqual([0, 1]);
    for (const f of [20, 100, 225, 500]) expect(hertzOf(dialOf(f))).toBeCloseTo(f, 9);
  });

  test("the formula holds with a large resistor and breaks with a small one", () => {
    const gap = (ohms: number) => {
      const p = AC_WALK.at(INITIAL, ohms);
      return p.formula - p.full;
    };
    expect(gap(300)).toBeLessThan(1);
    expect(gap(50)).toBeGreaterThan(1);
    expect(gap(5)).toBeGreaterThan(400);
  });
});

test("every sum printed gives the number printed", () => {
  for (const parts of PARTS)
    for (const more of [{}, { hertz: 317, ohms: 65, henries: 130, farads: 3 }]) {
      const s = { ...INITIAL, parts, ...more };
      for (const f of happensOf(s).formulas) {
        const m = /^[XZI] = (?:(.+) = )?(−?[\d.]+) [ΩA]$/.exec(f.worked)!;
        const sum = (m[1] ?? m[2]!)
          .replace(/−/g, "-")
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/2π/g, "2*Math.PI")
          .replace(/²/g, "**2")
          .replace(/√\(/g, "Math.sqrt(");
        const value = Number(new Function(`return ${sum}`)());
        const said = Number(m[2]!.replace("−", "-"));
        expect(Math.abs(value - said), f.worked).toBeLessThanOrEqual(0.006 * Math.abs(said) + 0.01);
      }
    }
});

describe("puzzles", () => {
  test("the capacitor is found from the frequency with the most on the ammeter, to 1 mA", () => {
    const p = AC_PUZZLES.find((x) => x.id === "unmarked")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const farads of p.secrets) {
      const s = p.start(farads);
      const read = (hertz: number) => Math.round(answerOf({ ...s, hertz }).current * 1e3);
      const all = Array.from({ length: 481 }, (_, i) => 20 + i);
      const most = Math.max(...all.map(read));
      // Whichever of the frequencies that show it is taken, the middle of them above all.
      for (const f of all.filter((v) => read(v) === most)) {
        const found = 1e6 / (4 * 9.87 * f * f * 0.05);
        expect(Math.abs(found - farads), `${farads} at ${f}`).toBeLessThan(p.within);
      }
    }
  });

  test("the guesses are what the bench then does", () => {
    const [higher, sharper] = AC_PUZZLES;
    if (higher?.kind !== "guess" || sharper?.kind !== "guess") throw new Error("not guesses");
    expect(answerOf(higher.to).current).toBeLessThan(answerOf(higher.from).current);
    expect(tunedOf(sharper.to)).toBe(tunedOf(sharper.from));
    expect(mostCurrent(sharper.to)).toBeGreaterThan(2 * mostCurrent(sharper.from));
    expect(Math.abs(reactanceOf(sharper.from))).toBeLessThan(0.2);
  });
});
