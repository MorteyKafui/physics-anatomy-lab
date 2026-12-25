import { describe, expect, test } from "bun:test";

import { Hand } from "../src/app/simulations/magnet-and-coil/hand";
import { happensOf } from "../src/app/simulations/magnet-and-coil/happens";
import {
  coilAt,
  generatorPeak,
  hardestPush,
  INITIAL,
  linesOfMagnet,
  ohmsOf,
  passTime,
  peakCurrent,
  peakOf,
  pushAt,
  TURN_INITIAL,
  turnAt,
} from "../src/app/simulations/magnet-and-coil/model";
import { COIL_PUZZLES } from "../src/app/simulations/magnet-and-coil/puzzles";
import { COIL_WALK } from "../src/app/simulations/magnet-and-coil/walk";

const over = (s = INITIAL, n = 400) =>
  Array.from({ length: n + 1 }, (_, i) => pushAt(s, (passTime(s) * i) / n));

describe("the magnet through the coil", () => {
  test("the e.m.f. is one kick each way, with none as the magnet passes the middle", () => {
    const run = over();
    expect(run[150]!.emf).toBeLessThan(0);
    expect(run[250]!.emf).toBeGreaterThan(0);
    expect(run[200]!.emf).toBeCloseTo(0, 12);
    expect(Math.max(...run.map((m) => Math.abs(m.emf)))).toBeCloseTo(peakOf(INITIAL), 3);
    for (const [i, m] of over({ ...INITIAL, south: true }).entries())
      expect(m.emf).toBeCloseTo(-run[i]!.emf, 12);
  });

  test("the coil never pushes the magnet the way it is going", () => {
    for (const s of [
      INITIAL,
      { ...INITIAL, south: true },
      { ...INITIAL, turns: 1000, speed: 1.5 },
    ]) {
      const most = hardestPush(s);
      expect(most).toBeGreaterThan(0);
      // Just past the middle the late current still helps by a hair, which is the coil's inductance.
      for (const m of over(s)) expect(m.push).toBeLessThan(0.02 * most);
      expect(Math.min(...over(s).map((m) => m.push))).toBeCloseTo(-most, 3);
    }
  });

  test("the work done against that push is the heat in the wire", () => {
    const n = 4000;
    const run = over(INITIAL, n);
    const seconds = passTime(INITIAL) / 1000 / n;
    const work = run.reduce((sum, m) => sum - m.push * INITIAL.speed * seconds, 0);
    const heat = run.reduce((sum, m) => sum + m.current ** 2 * ohmsOf(INITIAL.turns) * seconds, 0);
    expect(Math.abs(work / heat - 1)).toBeLessThan(0.005);
  });

  test("the area of a kick is the flux that went in, however fast", () => {
    for (const speed of [0.25, 0.5, 1.5]) {
      const s = { ...INITIAL, speed };
      const n = 2000;
      const seconds = passTime(s) / 1000 / n;
      const run = over(s, n);
      const area = run.slice(0, n / 2).reduce((sum, m) => sum + m.emf * seconds, 0);
      expect(area).toBeCloseTo(-s.turns * (run[n / 2]!.flux - run[0]!.flux), 4);
    }
  });

  test("an open switch leaves the e.m.f. and takes away the current and the push", () => {
    const open = { ...INITIAL, open: true };
    for (const [i, m] of over(open).entries()) {
      expect(m.current).toBe(0);
      expect(m.push).toBeCloseTo(0, 15);
      expect(m.emf).toBe(over(INITIAL)[i]!.emf);
    }
    expect(peakCurrent(open)).toBe(0);
  }, 20_000);

  test("by hand and by the winder it is the same e.m.f., and held still there is none", () => {
    const m = pushAt(INITIAL, 170);
    expect(coilAt(INITIAL, m.place, INITIAL.speed).emf).toBe(m.emf);
    expect(coilAt(INITIAL, 10, 0).emf).toBe(0);
    const hand = new Hand();
    Object.assign(hand, { place: 0, from: 0, want: 20 });
    hand.move(0.016);
    expect(hand.speed).toBeGreaterThan(0.1);
    for (let i = 0; i < 60; i += 1) hand.move(0.016);
    expect([hand.place, hand.speed]).toEqual([20, 0]);
  });

  test("the formula holds for a hand and breaks for a shot", () => {
    const at = (v: number) => COIL_WALK.at(INITIAL, v);
    expect(at(1.5).formula - at(1.5).full).toBeLessThan(5);
    expect(at(10).formula - at(10).full).toBeGreaterThan(20);
  });

  test("the magnet's field lines are drawn, the same above and below", () => {
    const ys = [...linesOfMagnet().matchAll(/[ML]-?[\d.]+ (-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(ys.length).toBeGreaterThan(500);
    expect(ys.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 6);
  });
});

describe("the generator", () => {
  test("is zero facing the field and highest edge on; the split ring keeps it one way", () => {
    const s = TURN_INITIAL;
    const peak = generatorPeak(s);
    expect(turnAt(s, 0).emf).toBe(0);
    expect(turnAt(s, 0.25).emf).toBeCloseTo(peak, 12);
    expect(turnAt(s, 0.75).out).toBeCloseTo(-peak, 12);
    expect(turnAt({ ...s, split: true }, 0.75).out).toBeCloseTo(peak, 12);
    expect(turnAt(s, 0.1).top).toBeLessThan(peak);
    expect(turnAt(s, 2).top).toBe(peak);
  });

  test("its turns are found from what the meter shows, to a thousandth of a volt", () => {
    const p = COIL_PUZZLES.find((x) => x.id === "turns")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const loops of p.secrets) {
      const s = p.start(loops);
      const read = Number(generatorPeak(s).toFixed(3));
      const found = read / ((s.field / 1000) * 0.002 * 2 * 3.14 * s.rate);
      expect(Math.abs(found - loops), String(loops)).toBeLessThan(p.within / 2);
    }
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of [
    INITIAL,
    { ...INITIAL, speed: 1.35, turns: 850 },
    TURN_INITIAL,
    { ...TURN_INITIAL, rate: 2.7, loops: 130, field: 35 },
  ])
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^\S+ = (.+) = ([\d.]+) (?:V|mA)$/.exec(f.worked)!;
      const sum = left!.replace(/×/g, "*").replace(/÷/g, "/").replace("2π", "2*Math.PI");
      const value = Number(new Function(`return ${sum}`)());
      expect(Math.abs(value - Number(right)), f.worked).toBeLessThan(0.002 * value + 0.051);
    }
});
