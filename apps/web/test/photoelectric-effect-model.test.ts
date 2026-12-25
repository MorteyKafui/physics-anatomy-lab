import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/photoelectric-effect/happens";
import {
  currentOf,
  electronvolts,
  fliersOf,
  formulaStops,
  frees,
  frequencyOf,
  INITIAL,
  isOf,
  leftOf,
  lightOf,
  photonOf,
  photonsOf,
  PLATES,
  reads0,
  stopsAt,
  thresholdOf,
  VOLTS,
  volts,
  wavelengthOf,
  type PhotoState,
} from "../src/app/simulations/photoelectric-effect/model";
import { PHOTO_PUZZLES } from "../src/app/simulations/photoelectric-effect/puzzles";
import { PHOTO_WALK } from "../src/app/simulations/photoelectric-effect/walk";

const every: PhotoState[] = PLATES.flatMap((plate) =>
  [180, 250, 400, 530, 700].flatMap((wavelength) =>
    [-5, -1, 0, 2, 5].flatMap((v) =>
      (["same", "copper"] as const).map((collector) => ({
        ...INITIAL,
        plate,
        wavelength,
        volts: v,
        collector,
      })),
    ),
  ),
);

describe("light on the plate", () => {
  test("frees electrons only below the metal's own wavelength, and brightness never matters", () => {
    for (const plate of PLATES) {
      const edge = thresholdOf({ ...INITIAL, plate });
      const at = (wavelength: number, power = 5) => ({ ...INITIAL, plate, wavelength, power });
      expect(frees(at(edge - 1))).toBe(true);
      expect(frees(at(edge + 1, 10))).toBe(false);
      expect(currentOf({ ...at(edge + 1, 10), volts: 5 })).toBe(0);
    }
  });

  test("the current climbs with the volts, stops at the stopping voltage and is never less than 0", () => {
    for (const s of every) {
      let was = 0;
      for (let v = VOLTS.min; v <= VOLTS.max; v += 0.25) {
        const now = currentOf({ ...s, volts: v });
        expect(now).toBeGreaterThanOrEqual(was);
        was = now;
      }
      if (frees(s) && stopsAt(s) < 5) {
        expect(currentOf({ ...s, volts: -stopsAt(s) - 0.001 })).toBe(0);
        expect(currentOf({ ...s, volts: -stopsAt(s) + 0.2 })).toBeGreaterThan(0);
      }
    }
  });

  test("with one metal for both the formula is right; with copper opposite it is not", () => {
    const s = { ...INITIAL, wavelength: 200 };
    expect(stopsAt(s)).toBeCloseTo(formulaStops(s), 12);
    expect(stopsAt({ ...s, collector: "copper" })).toBeCloseTo(formulaStops(s) - 2.29, 12);
  });

  test("what is drawn does what the current says", () => {
    for (const s of every) {
      const fliers = fliersOf(s);
      expect(fliers.length > 0).toBe(frees(s));
      if (!frees(s)) continue;
      const over = fliers.filter((f) => f.arrives).length / fliers.length;
      const share = currentOf(s) / currentOf({ ...s, volts: 20 });
      expect(Math.abs(over - share), JSON.stringify(s)).toBeLessThan(1 / fliers.length + 1e-9);
      for (const f of fliers) {
        expect(f.at(0)).toBe(0);
        expect(f.time).toBeGreaterThan(0);
        expect(f.time).toBeLessThanOrEqual(9);
      }
    }
    expect(photonsOf({ ...INITIAL, power: 0 })).toBe(0);
    expect(photonsOf({ ...INITIAL, wavelength: 700 })).toBeGreaterThan(
      photonsOf({ ...INITIAL, wavelength: 350 }),
    );
  });

  test("says which way things stand, and names the light", () => {
    const violet = { ...INITIAL, wavelength: 400 };
    expect(isOf(INITIAL)).toBe("none");
    expect(isOf({ ...violet, power: 0 })).toBe("dark");
    expect(isOf({ ...violet, volts: 1 })).toBe("all");
    expect(isOf({ ...violet, volts: -0.3 })).toBe("some");
    expect(isOf({ ...violet, volts: -2 })).toBe("stopped");
    expect([lightOf(200), lightOf(400), lightOf(532), lightOf(650)]).toEqual([
      "ultraviolet",
      "violet",
      "green",
      "red",
    ]);
    expect(wavelengthOf(frequencyOf(400))).toBeCloseTo(400, 6);
    expect(volts(-0.001)).toBe("0.00 V");
    expect(electronvolts(-0.5)).toBe("−0.50 eV");
  });

  test("the formula holds for collectors like the plate and breaks for others", () => {
    const gap = (c: number) => PHOTO_WALK.at(INITIAL, c).formula - PHOTO_WALK.at(INITIAL, c).full;
    expect(gap(2.4)).toBeLessThan(0.1);
    expect(gap(4.6)).toBeGreaterThan(2);
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of every)
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^Eₘ? = (.+) = (−?[\d.]+) eV$/.exec(f.worked)!;
      const value = Number(new Function(`return ${left!.replace("×", "*").replace("−", "-")}`)());
      const said = Number(right!.replace("−", "-"));
      expect(Math.abs(value - said), f.worked).toBeLessThanOrEqual(0.0061);
    }
});

describe("puzzles", () => {
  test("the metal is found from the first volts at which the meter reads nothing", () => {
    const p = PHOTO_PUZZLES.find((x) => x.id === "metal")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const secret of p.secrets) {
      const s = p.start(secret);
      let v = 0;
      while (!reads0({ ...s, volts: v })) v = Math.round((v - 0.05) * 100) / 100;
      const found = Number(photonOf(s).toFixed(2)) + v;
      expect(Math.abs(found - secret), String(secret)).toBeLessThan(p.within);
      expect(leftOf(s)).toBeLessThan(5);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [brighter, zinc] = PHOTO_PUZZLES;
    if (brighter?.kind !== "guess" || zinc?.kind !== "guess") throw new Error("not guesses");
    expect(currentOf(brighter.to) / currentOf(brighter.from)).toBeCloseTo(2, 9);
    expect(leftOf(brighter.to)).toBe(leftOf(brighter.from));
    expect([frees(zinc.from), frees(zinc.to)]).toEqual([true, false]);
  });
});
