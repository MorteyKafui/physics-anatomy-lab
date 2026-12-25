import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/electron-beam.json";
import { beamPath, beamRadius, beamSpeed, helmholtzField, simpleSpeed } from "../src";

const { long, half } = fixture;
const TUBE = { volts: 3000, electric: 0, magnetic: 0, long, half };

describe("a beam of electrons", () => {
  test("has the speed that relativity gives it, and never that of light", () => {
    for (const s of fixture.speeds)
      expect(Math.abs(beamSpeed(s.volts) / s.speed - 1)).toBeLessThan(1e-9);
    expect(simpleSpeed(500) / beamSpeed(500)).toBeCloseTo(1, 2);
    expect(simpleSpeed(5e5)).toBeGreaterThan(299792458);
    expect(beamSpeed(5e8)).toBeLessThan(299792458);
  });

  test("ends where an adaptive solver has it end, on the screen or on a plate", () => {
    for (const p of fixture.paths) {
      const now = beamPath({ ...p, long, half });
      const [x, y] = now.points.at(-1)!;
      const name = JSON.stringify(p);
      expect(now.stopped, name).toBe(p.end.stopped);
      expect(Math.abs(x - p.end.x), name).toBeLessThan(5e-6);
      expect(Math.abs(y - p.end.y), name).toBeLessThan(5e-6);
    }
  });

  test("goes round a circle in a magnetic field, all of it at one distance from its middle", () => {
    const magnetic = 1.2e-3;
    const r = beamRadius(TUBE.volts, magnetic);
    for (const [x, y] of beamPath({ ...TUBE, magnetic }).points.slice(0, -1))
      expect(Math.hypot(x, y + r)).toBeCloseTo(r, 9);
  });

  test("goes straight where the two pushes are equal, E = vB", () => {
    const magnetic = 0.9e-3;
    const electric = beamSpeed(TUBE.volts) * magnetic;
    const { points, stopped } = beamPath({ ...TUBE, magnetic, electric });
    expect(stopped).toBe(false);
    for (const [, y] of points) expect(Math.abs(y)).toBeLessThan(1e-9);
  });

  test("the coils' field is both coils' added up", () => {
    const c = fixture.coils;
    expect(helmholtzField(c.turns, c.radius, c.current)).toBeCloseTo(c.field, 9);
  });
});
