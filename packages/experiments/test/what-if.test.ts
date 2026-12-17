import { describe, expect, test } from "bun:test";
import { finalTemperature, WATER_SPECIFIC_HEAT_CAPACITY } from "@pa/physics";

import {
  convergingLens,
  hotSolid,
  lensPins,
  methodOfMixtures,
  ohmsLaw,
  whatIfModelFor,
  WHAT_IF_MODELS,
  type WhatIfModel,
  type WhatIfSet,
} from "../src";

/** Every practical in the lab but the pendulum (which has its own): each must have a What if. */
const LAB = [ohmsLaw.id, convergingLens.id, lensPins.id, methodOfMixtures.id, hotSolid.id];

/** Every set the controls can reach at their ends, every option of each choice. */
function corners(m: WhatIfModel): WhatIfSet[] {
  let sets: Record<string, number>[] = [{ ...m.asSet }];
  for (const c of m.controls) {
    const values = c.kind === "slider" ? [c.min, c.max] : c.options.map((o) => o.value);
    sets = sets.flatMap((s) => values.map((v) => ({ ...s, [c.id]: v })));
  }
  return sets;
}

describe("every practical in the lab", () => {
  test.each(LAB)("%s has a What if", (id) => {
    expect(whatIfModelFor(id)).toBeDefined();
  });
});

describe.each(WHAT_IF_MODELS.map((m) => [m.experiment, m] as const))("%s", (_, m) => {
  test("the lab's own set-up is within every control, on a step", () => {
    for (const c of m.controls) {
      const v = m.asSet[c.id]!;
      if (c.kind === "slider") {
        expect(v).toBeGreaterThanOrEqual(c.min);
        expect(v).toBeLessThanOrEqual(c.max);
        const steps = (v - c.min) / c.step;
        expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
      } else expect(c.options.map((o) => o.value)).toContain(v);
    }
  });

  test("every corner of the controls gives a prediction, never NaN", () => {
    for (const set of corners(m)) {
      const p = m.predict(set);
      for (const q of p.quantities)
        if (q.value !== undefined) expect(Number.isFinite(q.value)).toBe(true);
    }
  });
});

describe("the predictions are the physics", () => {
  test("Ohm's law: the line through the lab's readings gives the cell's E and r", () => {
    const m = whatIfModelFor(ohmsLaw.id)!;
    const q = Object.fromEntries(m.predict(m.asSet).quantities.map((x) => [x.id, x.value]));
    expect(q.E).toBeCloseTo(ohmsLaw.cell.emf, 2);
    expect(q.r).toBeCloseTo(ohmsLaw.cell.internalResistance, 2);
  });

  test("Ohm's law: three cells and a small resistor send the ammeter past full scale", () => {
    const m = whatIfModelFor(ohmsLaw.id)!;
    const p = m.predict({ emf: 4.5, r: 0.5, R: 0.5 });
    expect(p.notes.map((x) => x.key)).toContain("ammeterOver");
  });

  test("lens: u = 2f gives v = 2f, same size; inside f the image is virtual", () => {
    const m = whatIfModelFor(convergingLens.id)!;
    const at = (u: number) => m.predict({ u, f: 15 });
    expect(at(30).quantities[0]!.value).toBeCloseTo(30, 10);
    expect(at(30).notes.map((x) => x.key)).toContain("same");
    expect(at(10).notes.map((x) => x.key)).toContain("virtual");
    expect(at(15).quantities[0]!.value).toBeUndefined();
  });

  test("water: the rise balances the heat, as the mixtures model has it", () => {
    const m = whatIfModelFor(methodOfMixtures.id)!;
    const q = Object.fromEntries(m.predict(m.asSet).quantities.map((x) => [x.id, x.value]));
    const cal = methodOfMixtures.calorimeter;
    const room = methodOfMixtures.room;
    const final = finalTemperature([
      { mass: 0.05, specificHeatCapacity: WATER_SPECIFIC_HEAT_CAPACITY, temperature: 65 },
      { mass: 0.04, specificHeatCapacity: WATER_SPECIFIC_HEAT_CAPACITY, temperature: room },
      { mass: cal.mass, specificHeatCapacity: cal.specificHeatCapacity, temperature: room },
    ]);
    expect(q.final).toBeCloseTo(final, 10);
    expect(q.T).toBeCloseTo(final - room, 10);
  });

  test("hot solid: aluminium warms the water more than copper", () => {
    const m = whatIfModelFor(hotSolid.id)!;
    const rise = (c: number) => m.predict({ ...m.asSet, c }).quantities[1]!.value!;
    expect(rise(900)).toBeGreaterThan(rise(390));
  });
});
