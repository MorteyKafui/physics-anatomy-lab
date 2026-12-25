import { describe, expect, test } from "bun:test";
import { discCapacitance } from "@pa/physics";

import { happensOf } from "../src/app/simulations/capacitor/happens";
import {
  capacitanceOf,
  CHARGING_INITIAL,
  DONE,
  energyAt,
  formulaOf,
  INITIAL,
  marksOf,
  momentOf,
  MOST_MARKS,
  platesOf,
  RELATIVE,
  SLABS,
  switched,
  tauOf,
  type CapState,
} from "../src/app/simulations/capacitor/model";
import { CAPACITOR_PUZZLES } from "../src/app/simulations/capacitor/puzzles";
import { CAPACITOR } from "../src/app/simulations/capacitor/sim";

describe("the plates", () => {
  test("the quick reading of what spills out is the exact one, within 1 part in 1000", () => {
    for (const across of [10, 14, 20, 24])
      for (const gap of [2, 3.5, 8, 21, 50])
        for (const slab of SLABS) {
          const exact = discCapacitance(across / 200, gap / 1e3, RELATIVE[slab]);
          expect(Math.abs(capacitanceOf({ across, gap, slab }) / exact - 1)).toBeLessThan(1e-3);
          expect(capacitanceOf({ across, gap, slab })).toBeGreaterThan(
            formulaOf({ across, gap, slab }),
          );
        }
  });

  test("joined, the volts stay and the charge changes; alone, the charge stays and the volts change", () => {
    const near = platesOf({ ...INITIAL, gap: 4 });
    expect(near.volts).toBe(200);
    expect(near.charge / platesOf(INITIAL).charge).toBeGreaterThan(1.8);
    const alone = switched(INITIAL);
    const far = platesOf({ ...alone, gap: 24 });
    expect(far.charge).toBe(platesOf(INITIAL).charge);
    expect(far.volts).toBeGreaterThan(400);
    // The work done pulling them apart is in the energy.
    expect(far.energy).toBeGreaterThan(2 * platesOf(alone).energy);
    expect(platesOf(switched({ ...alone, gap: 24 })).volts).toBe(200);
  });

  test("a slab lets more on while joined, and lowers the volts of what is alone", () => {
    const glass = (s: CapState) => platesOf({ ...s, slab: "glass" });
    expect(glass(INITIAL).charge / platesOf(INITIAL).charge).toBeGreaterThan(5);
    expect(glass(switched(INITIAL)).volts).toBeLessThan(40);
  });

  test("there are more marks for more charge, none for none, and never more than fit", () => {
    expect(marksOf({ ...INITIAL, volts: 0 })).toBe(0);
    expect(marksOf({ ...INITIAL, gap: 4 })).toBeGreaterThan(1.7 * marksOf(INITIAL));
    expect(marksOf({ ...INITIAL, gap: 2, slab: "glass", volts: 500 })).toBe(MOST_MARKS);
  });

  test("a link brings back plates that were left alone, with their charge", () => {
    const alone = { ...switched(INITIAL), gap: 20, volts: 0 };
    const link = new URLSearchParams(CAPACITOR.encode(alone)).toString();
    const back = CAPACITOR.decode(link, INITIAL);
    expect(back.joined).toBe(false);
    expect(platesOf(back).volts).toBeCloseTo(platesOf(alone).volts, 0);
    expect(platesOf(CAPACITOR.decode("q=1e99&d=2", INITIAL)).charge).toBeLessThan(1e-5);
  });
});

describe("charging", () => {
  const s = CHARGING_INITIAL;
  test("63% after one time constant, over 99% when it ends, and the other way round to empty", () => {
    expect(tauOf(s)).toBeCloseTo(4.7, 12);
    expect(momentOf(s, 4.7).volts / 9).toBeCloseTo(0.632, 3);
    expect(momentOf(s, DONE * 4.7).volts / 9).toBeGreaterThan(0.99);
    const empty = { ...s, way: "empty" } as const;
    expect(momentOf(empty, 0).volts).toBe(9);
    expect(momentOf(empty, 4.7).current).toBeLessThan(0);
  });

  test("half of what the battery gives is heat, and all of the energy is there at every moment", () => {
    for (const ohms of [1, 47]) {
      const end = energyAt({ ...s, ohms }, 30 * tauOf({ ...s, ohms }));
      expect(end.heat / end.kept).toBeCloseTo(1, 6);
    }
    const empty = { ...s, way: "empty" } as const;
    for (const time of [0, 2, 9]) {
      const e = energyAt(empty, time);
      expect(e.kept + e.heat).toBeCloseTo(0.5 * 0.47 * 81, 6);
    }
  });
});

describe("words and puzzles", () => {
  const value = (text: string) =>
    Number(
      new Function(
        `return ${text
          .replace(/([\d.]+)²/g, "($1*$1)")
          .replace(/×/g, "*")
          .replace(/÷/g, "/")}`,
      )(),
    );
  test("every sum printed gives the number printed", () => {
    for (const s of [
      INITIAL,
      { ...INITIAL, slab: "glass", gap: 2, across: 11 } as const,
      { ...switched(INITIAL), gap: 30 },
      CHARGING_INITIAL,
      { ...CHARGING_INITIAL, ohms: 33, farads: 220, emf: 4.5, way: "empty" } as const,
    ])
      for (const f of happensOf(s).formulas) {
        const [, left, right] = /^[A-Zτ] = (.+) = ([\d.]+) [a-zA-Zµ]+$/.exec(f.worked)!;
        const printed = Number(right);
        expect(Math.abs(value(left!) - printed), f.worked).toBeLessThanOrEqual(
          Math.max(0.011 * printed, / V$/.test(f.worked) ? 0.51 : 0),
        );
      }
  });

  test("the unmarked can is what the time to 6.3 V gives, read to a tenth of a second", () => {
    const p = CAPACITOR_PUZZLES.find((x) => x.id === "unmarked")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const farads of p.secrets) {
      const s = p.start(farads);
      // The first tenth of a second at which the meter has come to 6.3 V, and the one before.
      let time = 0;
      while (momentOf(s, time).volts < 6.3) time += 0.1;
      const nearest =
        6.3 - momentOf(s, time - 0.1).volts < momentOf(s, time).volts - 6.3 ? time - 0.1 : time;
      expect(Math.abs(nearest * 100 - farads), String(farads)).toBeLessThanOrEqual(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [pull, battery] = CAPACITOR_PUZZLES;
    if (pull?.kind !== "guess" || battery?.kind !== "guess") throw new Error("not guesses");
    expect(platesOf(pull.from).volts).toBeCloseTo(200, 6);
    expect(platesOf(pull.to).volts).toBeGreaterThan(400);
    expect(tauOf(battery.to)).toBe(tauOf(battery.from));
  });
});
