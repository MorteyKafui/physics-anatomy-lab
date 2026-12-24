import { describe, expect, test } from "bun:test";
import fixtures from "../../../validation/fixtures/sonometer.json";
import {
  antinodePositions,
  drivenDisplacement,
  drivenTravellingWaves,
  drivenWire,
  drivenPhase,
  drivenResponse,
  forkAmplitude,
  harmonicFrequency,
  harmonicWavelength,
  linearDensity,
  modeDisplacement,
  nodePositions,
  loadFromNote,
  pluckedDisplacement,
  pluckedWire,
  pluckMixture,
  resonanceBand,
  resonantLength,
  riderExcitation,
  riderThrown,
  SONOMETER_WIRES,
  sonometer,
  sonometerWireById,
  STANDARD_GRAVITY,
  tensionFromLoad,
  waveSpeed,
  wireLinearDensity,
} from "../src";

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const must = <T>(x: T | undefined): T => {
  if (x === undefined) throw new Error("expected a result");
  return x;
};

describe("level 1: model against the analytic results", () => {
  test("a 30 SWG steel wire has μ ≈ 0.61 g m⁻¹", () => {
    const mu = wireLinearDensity(must(sonometerWireById("steel-30")));
    expect(mu).toBeCloseTo((7850 * Math.PI * (0.0124 * 0.0254) ** 2) / 4, 15);
    expect(mu * 1000).toBeCloseTo(0.6118, 3);
  });

  test("thinner gauges are lighter, 28 to 32 SWG", () => {
    const mus = SONOMETER_WIRES.map(wireLinearDensity);
    for (let i = 1; i < mus.length; i++) expect(mus[i]!).toBeLessThan(mus[i - 1]!);
  });

  test("tension is M g less the pulley's loss", () => {
    expect(tensionFromLoad(2, 9.81)).toBeCloseTo(19.62, 12);
    expect(tensionFromLoad(2, 9.81, 0.005)).toBeCloseTo(19.62 * 0.995, 12);
    expect(tensionFromLoad(1)).toBe(STANDARD_GRAVITY);
  });

  test("a worked example: 2.5 kg on 30 SWG over 0.40 m sounds about 252 Hz", () => {
    const mu = wireLinearDensity(must(sonometerWireById("steel-30")));
    const r = must(sonometer({ mu, load: 2.5, length: 0.4, g: 9.81 }));
    expect(r.tension).toBeCloseTo(24.525, 10);
    expect(r.speed).toBeCloseTo(Math.sqrt(24.525 / mu), 10);
    expect(r.frequency).toBeCloseTo(r.speed / 0.8, 10);
    expect(r.frequency).toBeGreaterThan(250);
    expect(r.frequency).toBeLessThan(254);
    expect(r.wavelength).toBe(0.8);
  });

  test("harmonics are whole multiples of the fundamental; λₙ = 2l / n", () => {
    const f1 = must(harmonicFrequency(1, 0.5, 200));
    expect(f1).toBe(200);
    for (const n of [2, 3, 4, 7]) {
      expect(must(harmonicFrequency(n, 0.5, 200))).toBeCloseTo(n * f1, 9);
      expect(must(harmonicWavelength(n, 0.5)) * must(harmonicFrequency(n, 0.5, 200))).toBeCloseTo(
        200,
        9,
      );
    }
  });

  test("resonant length inverts the harmonic frequency", () => {
    const l = must(resonantLength(256, 200, 2));
    expect(must(harmonicFrequency(2, l, 200))).toBeCloseTo(256, 9);
  });

  test("the mode has nodes at kl/n and antinodes halfway between", () => {
    const n = 3;
    const l = 0.6;
    for (const x of must(nodePositions(n, l))) {
      expect(Math.abs(must(modeDisplacement(n, x, 0.0001, l, 200, 0.002)))).toBeLessThan(1e-15);
    }
    for (const x of must(antinodePositions(n, l))) {
      expect(Math.abs(must(modeDisplacement(n, x, 0, l, 200, 0.002)))).toBeCloseTo(0.002, 15);
    }
  });

  test("the mode repeats every period 1 / fₙ", () => {
    const f2 = must(harmonicFrequency(2, 0.6, 200));
    const a = must(modeDisplacement(2, 0.11, 0.00037, 0.6, 200, 0.002));
    const b = must(modeDisplacement(2, 0.11, 0.00037 + 1 / f2, 0.6, 200, 0.002));
    expect(b).toBeCloseTo(a, 15);
  });

  test("the driven response peaks near Q at resonance, a quarter turn behind", () => {
    expect(must(drivenResponse(256, 256, 170))).toBeCloseTo(170, 9);
    expect(must(drivenPhase(256, 256, 170))).toBeCloseTo(Math.PI / 2, 12);
    expect(must(drivenResponse(1e-6, 256, 170))).toBeCloseTo(1, 9);
    expect(must(drivenPhase(1e4, 256, 170))).toBeGreaterThan(3.1);
  });

  test("a centred rider is thrown at the resonant length, not 1 % away", () => {
    const v = 200;
    const l0 = must(resonantLength(256, v));
    const d = { length: l0, speed: v, frequency: 256, q: 170 };
    expect(riderThrown(d, 0.5)).toBe(true);
    expect(riderThrown({ ...d, length: l0 * 1.01 }, 0.5)).toBe(false);
    expect(riderThrown({ ...d, length: l0 * 0.99 }, 0.5)).toBe(false);
  });

  test("a rider at a node of the resonating mode stays put", () => {
    const v = 200;
    // Second harmonic resonant: the middle of the wire is a node.
    const l = must(resonantLength(256, v, 2));
    const d = { length: l, speed: v, frequency: 256, q: 170 };
    expect(riderThrown(d, 0.5)).toBe(false);
    expect(riderThrown(d, 0.25)).toBe(true);
  });

  test("the resonance band brackets the resonant length and narrows as Q rises", () => {
    const l0 = must(resonantLength(256, 200));
    const [lo, hi] = must(resonanceBand(256, 200, 140));
    expect(lo).toBeLessThan(l0);
    expect(hi).toBeGreaterThan(l0);
    const [lo2, hi2] = must(resonanceBand(256, 200, 200));
    expect(hi2 - lo2).toBeLessThan(hi - lo);
    // Its edges are exactly where the centred rider's excitation reaches 1.
    for (const edge of [lo, hi]) {
      const e = must(riderExcitation({ length: edge, speed: 200, frequency: 256, q: 140 }, 0.5));
      expect(e).toBeCloseTo(1, 9);
    }
  });

  test("a weak strike throws no rider at any length", () => {
    expect(resonanceBand(256, 200, 170, 0.4)).toBeUndefined();
  });

  test("a fork struck on the pad decays from 1 with its time constant", () => {
    expect(forkAmplitude(0, 4)).toBe(1);
    expect(must(forkAmplitude(4, 4))).toBeCloseTo(Math.exp(-1), 15);
    expect(must(forkAmplitude(1, 4, false))).toBeLessThan(must(forkAmplitude(1, 4)));
    expect(forkAmplitude(-1, 4)).toBe(0);
  });
});

describe("level 1: the running waves and the plucked wire", () => {
  const d = { length: 0.39, speed: 199.7, frequency: 256, q: 170 };
  test("the two running waves add up to the driven standing wave", () => {
    for (const x of [0.01, 0.1, 0.2, 0.3]) {
      for (const t of [0, 0.0007, 0.0031]) {
        const [right, left] = must(drivenTravellingWaves(d, x, t, 1e-6));
        expect(right + left).toBeCloseTo(must(drivenDisplacement(d, x, t, 1e-6)), 18);
      }
    }
  });

  test("many places at once are the same as one at a time, driven or plucked", () => {
    const places = [0, 0.01, 0.13, 0.2, 0.31, 0.39];
    for (const frequency of [100, 256, 1331.5]) {
      const many = { ...d, frequency, modes: 12 };
      const wire = must(drivenWire(many, places, 2e-6));
      for (const t of [0, 0.0007, 0.0031]) {
        const [all, waves] = [wire.at(t), wire.waves(t)];
        places.forEach((x, i) => {
          expect(all[i]!).toBeCloseTo(must(drivenDisplacement(many, x, t, 2e-6)), 15);
          expect(Math.abs(all[i]!)).toBeLessThanOrEqual(wire.swing[i]! + 1e-18);
          const [right, left] = must(drivenTravellingWaves(many, x, t, 2e-6));
          // At the bridges themselves the two still cancel, but neither is nothing.
          if (x > 0 && x < d.length) {
            expect(waves.right[i]!).toBeCloseTo(right, 15);
            expect(waves.left[i]!).toBeCloseTo(left, 15);
          }
        });
      }
    }
    const pluck = { length: 0.39, speed: 199.7, q: 170 };
    const plucked = must(pluckedWire(pluck, places, 0.0002, 0.2));
    for (const t of [0, 0.0011, 0.0157])
      plucked(t).forEach((y, i) =>
        expect(y).toBeCloseTo(must(pluckedDisplacement(pluck, places[i]!, t, 0.0002, 0.2)), 15),
      );
    expect(drivenWire({ ...d, q: 0 }, places, 1)).toBeUndefined();
    expect(pluckedWire({ ...pluck, q: 0.4 }, places, 1)).toBeUndefined();
  });

  test("each running wave moves: the right-hand one a little later is shifted to +x", () => {
    // One mode alone (far from the others' resonances, its own term dominates near resonance).
    const one = { ...d, modes: 1 };
    const v = d.speed;
    const dt = 1e-5;
    const [r0] = must(drivenTravellingWaves(one, 0.15, 0, 1));
    const [r1] = must(drivenTravellingWaves(one, 0.15 + v * dt, dt, 1));
    // A single mode's running wave moves at ω/k = 2lf/n, which is v only at resonance.
    const c = 2 * d.length * d.frequency;
    const [r2] = must(drivenTravellingWaves(one, 0.15 + c * dt, dt, 1));
    expect(r2).toBeCloseTo(r0, 9);
    expect(Math.abs(r1 - r0)).toBeGreaterThan(0);
  });

  test("outside the bridges both waves are zero; bad input gives no result", () => {
    expect(drivenTravellingWaves(d, 0, 0, 1)).toEqual([0, 0]);
    expect(drivenTravellingWaves(d, 0.39, 0, 1)).toEqual([0, 0]);
    expect(drivenTravellingWaves({ ...d, q: 0 }, 0.1, 0, 1)).toBeUndefined();
    expect(drivenTravellingWaves(d, 0.1, 0, -1)).toBeUndefined();
  });

  const p = { length: 0.39, speed: 199.7, q: 170 };
  test("at t = 0 the modes add up to the triangle the wire was pulled into", () => {
    const many = { ...p, modes: 256 };
    for (const at of [0.5, 0.2]) {
      for (const x of [0.05, 0.1, 0.195, 0.3]) {
        const peak = at * p.length;
        const want = x <= peak ? (0.002 * x) / peak : (0.002 * (p.length - x)) / (p.length - peak);
        expect(Math.abs(must(pluckedDisplacement(many, x, 0, 0.002, at)) - want)).toBeLessThan(
          // The series converges as 1/N at the corner: 256 modes are within 0.5 % of the height.
          1e-5,
        );
      }
    }
  });

  test("a pluck is made of the harmonics the independent model finds in it", () => {
    expect(fixtures.mixtures.length).toBe(6);
    for (const m of fixtures.mixtures) {
      const shares = must(pluckMixture(m.at));
      expect(shares[0]).toBe(1);
      for (const [i, share] of m.shares.entries())
        expect(Math.abs(shares[i]! - share), `n = ${i + 1} at ${m.at}`).toBeLessThan(2e-5);
    }
    expect(pluckMixture(0)).toBeUndefined();
    expect(pluckMixture(0.5, 0)).toBeUndefined();
  });

  test("the load comes back from the note it gives", () => {
    for (const s of fixtures.setups)
      expect(
        rel(
          must(loadFromNote(s.harmonics[0]!.frequency, s.length, s.mu, s.g, s.pulleyLoss)),
          s.load,
        ),
      ).toBeLessThan(1e-7);
    expect(loadFromNote(-1, 0.5, 0.0006)).toBeUndefined();
  });

  test("plucked in the middle, the shape stays symmetric: only odd harmonics", () => {
    for (const t of [0, 0.001, 0.0042]) {
      const a = must(pluckedDisplacement(p, 0.1, t, 0.002));
      const b = must(pluckedDisplacement(p, p.length - 0.1, t, 0.002));
      expect(a).toBeCloseTo(b, 15);
    }
  });

  test("the plucked wire returns after one period of its fundamental, a little smaller", () => {
    const f1 = must(harmonicFrequency(1, p.length, p.speed));
    const period = 1 / f1;
    const y0 = must(pluckedDisplacement(p, p.length / 2, 0, 0.002));
    const y1 = must(pluckedDisplacement(p, p.length / 2, period, 0.002));
    expect(y1).toBeLessThan(y0);
    expect(y1).toBeGreaterThan(0.9 * y0);
    // And it dies away: after Q / (π f₁) seconds the fundamental is down to 1/e.
    const late = must(pluckedDisplacement(p, p.length / 2, 50 * period, 0.002));
    expect(Math.abs(late)).toBeLessThan(0.5 * y0);
  });

  test("outside the bridges it is zero; bad input gives no result", () => {
    expect(pluckedDisplacement(p, 0, 0, 0.002)).toBe(0);
    expect(pluckedDisplacement(p, 0.1, -1, 0.002)).toBeUndefined();
    expect(pluckedDisplacement(p, 0.1, 0, 0.002, 1)).toBeUndefined();
    expect(pluckedDisplacement({ ...p, q: 0.4 }, 0.1, 0, 0.002)).toBeUndefined();
  });
});

describe("level 2: agrees with the independent Python model", () => {
  test("wires: μ from diameter and density", () => {
    expect(fixtures.wires.length).toBe(5);
    for (const w of fixtures.wires) {
      const ours = must(SONOMETER_WIRES.find((x) => x.swg === w.swg));
      expect(rel(ours.diameter, w.diameter)).toBeLessThan(1e-15);
      expect(rel(must(linearDensity(w.diameter, w.density)), w.mu)).toBeLessThan(1e-14);
      expect(rel(wireLinearDensity(ours), w.mu)).toBeLessThan(1e-14);
    }
  });

  test("set-ups: T, v, and fₙ against the string's eigenfrequencies", () => {
    expect(fixtures.setups.length).toBeGreaterThan(30);
    for (const s of fixtures.setups) {
      for (const h of s.harmonics) {
        const r = must(sonometer({ ...s, harmonic: h.n }));
        expect(rel(r.tension, s.tension)).toBeLessThan(1e-14);
        expect(rel(r.speed, s.speed)).toBeLessThan(1e-14);
        // The eigenvalue solver is accurate to about 1e-10 after extrapolation.
        expect(rel(r.frequency, h.frequency)).toBeLessThan(1e-8);
        expect(rel(r.wavelength, h.wavelength)).toBeLessThan(1e-15);
      }
    }
  });

  test("driven response and phase", () => {
    for (const c of fixtures.responses) {
      expect(rel(must(drivenResponse(c.drive, c.natural, c.q)), c.response)).toBeLessThan(1e-12);
      expect(Math.abs(must(drivenPhase(c.drive, c.natural, c.q)) - c.phase)).toBeLessThan(1e-12);
    }
  });

  test("mode displacement", () => {
    for (const c of fixtures.modes) {
      const y = must(modeDisplacement(c.n, c.x, c.t, c.length, c.speed, c.amplitude));
      expect(Math.abs(y - c.displacement)).toBeLessThan(1e-15);
    }
  });

  test("driven displacement, summed over four modes", () => {
    for (const c of fixtures.driven) {
      const y = must(drivenDisplacement(c, c.x, c.t, c.drive));
      expect(Math.abs(y - c.displacement)).toBeLessThan(
        1e-12 * Math.max(1e-5, Math.abs(c.displacement)) + 1e-18,
      );
    }
  });

  test("rider excitation", () => {
    for (const c of fixtures.riders) {
      const e = must(riderExcitation(c, c.riderAt, c.strength));
      expect(rel(e, c.excitation)).toBeLessThan(1e-12);
    }
  });

  test("the two running waves", () => {
    expect(fixtures.travelling.length).toBeGreaterThan(10);
    for (const c of fixtures.travelling) {
      const [right, left] = must(drivenTravellingWaves(c, c.x, c.t, c.drive));
      const scale = Math.max(Math.abs(c.waves[0]!), Math.abs(c.waves[1]!), 1e-12);
      expect(Math.abs(right - c.waves[0]!) / scale).toBeLessThan(1e-11);
      expect(Math.abs(left - c.waves[1]!) / scale).toBeLessThan(1e-11);
    }
  });

  test("the plucked wire, closed form against projection and an ODE solver", () => {
    expect(fixtures.plucked.length).toBeGreaterThan(30);
    for (const c of fixtures.plucked) {
      const y = must(pluckedDisplacement(c, c.x, c.t, c.height, c.at));
      expect(Math.abs(y - c.displacement)).toBeLessThan(1e-11);
    }
  });

  test("resonance bands, closed form against root-finding", () => {
    expect(fixtures.bands.some((b) => b.band === null)).toBe(true);
    for (const c of fixtures.bands) {
      const ours = resonanceBand(c.frequency, c.speed, c.q, c.strength, c.n);
      if (c.band === null) {
        expect(ours).toBeUndefined();
      } else {
        const [lo, hi] = must(ours);
        expect(rel(lo, c.band[0]!)).toBeLessThan(1e-10);
        expect(rel(hi, c.band[1]!)).toBeLessThan(1e-10);
      }
    }
  });
});

describe("inputs outside the physical range give no result", () => {
  test.each([
    ["no wire", () => linearDensity(0, 7850)],
    ["negative density", () => linearDensity(3e-4, -1)],
    ["no load", () => tensionFromLoad(0)],
    ["NaN load", () => tensionFromLoad(Number.NaN)],
    ["the pulley takes it all", () => tensionFromLoad(1, 9.81, 1)],
    ["negative loss", () => tensionFromLoad(1, 9.81, -0.1)],
    ["slack wire", () => waveSpeed(0, 6e-4)],
    ["infinite tension", () => waveSpeed(Infinity, 6e-4)],
    ["harmonic 0", () => harmonicFrequency(0, 0.5, 200)],
    ["harmonic 1.5", () => harmonicFrequency(1.5, 0.5, 200)],
    ["no length", () => harmonicWavelength(1, 0)],
    ["no frequency", () => resonantLength(0, 200)],
    ["negative amplitude", () => modeDisplacement(1, 0.1, 0, 0.5, 200, -1)],
    ["no Q", () => drivenResponse(256, 256, 0)],
    [
      "rider off the wire",
      () => riderExcitation({ length: 0.4, speed: 200, frequency: 256, q: 170 }, 1.2),
    ],
    [
      "no modes",
      () => riderExcitation({ length: 0.4, speed: 200, frequency: 256, q: 170, modes: 0 }, 0.5),
    ],
    ["no time constant", () => forkAmplitude(1, 0)],
    ["a set-up with no load", () => sonometer({ mu: 6e-4, load: 0, length: 0.4 })],
  ])("%s", (_name, f) => {
    expect(f()).toBeUndefined();
  });

  test("outside the bridges the wire does not move", () => {
    expect(modeDisplacement(1, 0, 0, 0.5, 200, 1)).toBe(0);
    expect(modeDisplacement(1, 0.7, 0, 0.5, 200, 1)).toBe(0);
  });
});
