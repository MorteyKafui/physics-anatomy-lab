import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/induction.json";
import { barFlux, barFluxSlope, coilCurrent, coilInductance, generatorAt } from "../src";

const { magnet, coil } = fixture;
const most = barFlux(magnet, coil.radius, 0);

describe("a magnet and a coil", () => {
  test("the flux agrees with the magnet's surface current added up by angle", () => {
    for (const f of fixture.flux)
      expect(Math.abs(barFlux(magnet, f.radius, f.z) - f.flux), `${f.radius} ${f.z}`).toBeLessThan(
        1e-6 * most,
      );
  });

  test("the slope is how the flux changes with distance", () => {
    const h = 1e-6;
    for (const z of [-0.06, -0.024, 0.003, 0.031]) {
      const slope = (barFlux(magnet, 0.02, z + h) - barFlux(magnet, 0.02, z - h)) / (2 * h);
      expect(Math.abs(barFluxSlope(magnet, 0.02, z) - slope)).toBeLessThan(1e-5 * (most / 0.02));
    }
    expect(barFluxSlope(magnet, 0.02, 0)).toBeCloseTo(0, 15);
  });

  test("the inductance agrees with filaments over the coil's bundle, within 1%", () => {
    for (const l of fixture.inductance)
      expect(Math.abs(coilInductance(l.turns, l.radius, l.side) / l.henries - 1)).toBeLessThan(
        0.01,
      );
  });

  test("the current agrees with the circuit's equation solved step by step, slow and quick", () => {
    for (const run of fixture.runs) {
      const span = run.times.at(-1)!;
      const steps = 4000;
      const i = coilCurrent(
        coil,
        (t) =>
          -coil.turns * barFluxSlope(magnet, coil.radius, run.start + run.speed * t) * run.speed,
        span,
        steps,
      );
      const top = Math.max(...run.currents.map(Math.abs));
      for (const [k, t] of run.times.entries()) {
        const at = (t / span) * steps;
        const j = Math.min(steps - 1, Math.floor(at));
        const now = i[j]! + (i[j + 1]! - i[j]!) * (at - j);
        expect(Math.abs(now - run.currents[k]!), `${run.speed} m/s`).toBeLessThan(2e-3 * top);
      }
    }
  });

  test("slowly it is e.m.f. ÷ R; a steady e.m.f. builds up over L ÷ R", () => {
    const c = { ohms: 40, henries: 0.04 };
    const i = coilCurrent(c, () => 2, 0.001, 500);
    expect(i[500]!).toBeCloseTo(0.05 * (1 - Math.exp(-1)), 12);
    const slow = coilCurrent(c, (t) => Math.sin(t), 1, 2000);
    expect(slow[2000]!).toBeCloseTo(Math.sin(1) / 40, 4);
  });
});

describe("a generator", () => {
  const g = { turns: 200, field: 0.1, area: 0.002, rate: 2 };
  test("its e.m.f. is how fast its flux changes, times its turns", () => {
    const h = 1e-7;
    for (const t of [0.01, 0.1, 0.33]) {
      const slope = (generatorAt(g, t + h).flux - generatorAt(g, t - h).flux) / (2 * h);
      expect(generatorAt(g, t).emf).toBeCloseTo(-200 * slope, 6);
    }
  });
  test("it is most a quarter of a turn on, when its flux is none: NBAω", () => {
    expect(generatorAt(g, 0).emf).toBe(0);
    expect(generatorAt(g, 0.125).emf).toBeCloseTo(200 * 0.1 * 0.002 * 4 * Math.PI, 12);
    expect(generatorAt(g, 0.125).flux).toBeCloseTo(0, 12);
  });
});
