import { describe, expect, test } from "bun:test";
import { topOf } from "../src/app/simulations/_screen/types";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  endOf,
  INITIAL,
  LOAD,
  momentOf,
  PUSH,
  readingsOf,
  runOf,
  SLOPE,
  spanOf,
  START,
  type TrolleyState,
} from "../src/app/simulations/trolley-on-a-ramp/model";
import { TROLLEY_ON_A_RAMP } from "../src/app/simulations/trolley-on-a-ramp/sim";
import { TROLLEY_WALK } from "../src/app/simulations/trolley-on-a-ramp/walk";

const sim = TROLLEY_ON_A_RAMP;
const run = sim.run!;
const found = (id: string, s: TrolleyState, before: readonly TrolleyState[] = [INITIAL]) =>
  sim.prompts.find((p) => p.id === id)!.found(s, before, {});
const all: TrolleyState[] = [SLOPE.min, 4, 8, 9, SLOPE.max].flatMap((slope) =>
  [START.min, 100, START.max].flatMap((start) =>
    [PUSH.min, 0.7, PUSH.max].flatMap((push) =>
      [LOAD.min, LOAD.max].flatMap((load) =>
        [false, true].map((pad) => ({ slope, start, push, load, pad })),
      ),
    ),
  ),
);

describe("the trolley's numbers", () => {
  test("on wheels it does a little less than g sin θ; on felt a good deal less", () => {
    const r = readingsOf(INITIAL);
    expect(r.formula).toBeCloseTo(9.80665 * Math.sin((8 * Math.PI) / 180), 10);
    expect(r.formula - r.acceleration).toBeGreaterThan(0.05);
    expect(r.formula - r.acceleration).toBeLessThan(0.12);
    expect(readingsOf({ ...INITIAL, slope: 12, pad: true }).acceleration).toBeCloseTo(
      ((Math.sin((12 * Math.PI) / 180) - 0.12 * Math.cos((12 * Math.PI) / 180)) * 9.80665 * 0.5) /
        0.524,
      10,
    );
  });

  test("whatever is set, every graph holds the whole run and nothing reads NaN", () => {
    for (const s of all) {
      const name = JSON.stringify(s);
      expect(spanOf(s), name).toBeGreaterThanOrEqual(endOf(s));
      const words = [
        sim.watch(s).value,
        sim.readout(s),
        run.ends!.said(s),
        ...sim.readings(s).map((r) => r.value),
        ...run.tracks.map((x) => x.label(s)),
        ...sim.graphs.map((g) => g.label(s)),
      ];
      for (const w of words) expect(w, name).not.toMatch(/NaN|undefined|Infinity|\{/);
      for (const track of run.tracks) {
        const [lo, hi] = track.range(s);
        expect(lo).toBeLessThan(hi);
        for (let i = 0; i <= 60; i++)
          for (const line of track.lines) {
            const v = line.at(s, Math.min(endOf(s), (endOf(s) * i) / 60));
            expect(v >= lo - 1e-9 && v <= hi + 1e-9, `${track.id} ${v} ${name}`).toBe(true);
          }
      }
      for (const g of sim.graphs) {
        const [x, y] = g.point(s);
        expect(x <= g.xMax && y >= 0 && y <= topOf(g, s), `${g.id} ${x} ${y}`).toBe(true);
      }
      expect(sim.same(sim.decode(new URLSearchParams(sim.encode(s)).toString(), INITIAL), s)).toBe(
        true,
      );
    }
  });

  test("once it has reached a stop there is no more line to draw", () => {
    const { ends } = runOf(INITIAL);
    expect(momentOf(INITIAL, ends * 0.99).v).toBeGreaterThan(1.5);
    expect(momentOf(INITIAL, ends + 0.01).x).toBeNaN();
    // One that friction holds goes on being where it is.
    const held = { ...INITIAL, slope: 7, pad: true };
    expect(momentOf(held, 1).x).toBeCloseTo(0.3, 12);
  });

  test("the four things to find are where they should be", () => {
    expect(found("steeper", { ...INITIAL, slope: 17 })).toBe(true);
    expect(found("steeper", { ...INITIAL, slope: 12 })).toBe(false);
    const heavy = { ...INITIAL, load: 500 };
    expect(found("heavier", heavy)).toBe(true);
    expect(found("heavier", { ...INITIAL, load: 250 })).toBe(false);
    // Its answer: the load changes the acceleration by a few parts in a hundred at most.
    expect(readingsOf(heavy).acceleration / readingsOf(INITIAL).acceleration).toBeCloseTo(1, 1);
    expect(found("return", { ...INITIAL, start: 160, push: 1.5 })).toBe(true);
    expect(found("return", { ...INITIAL, push: 1.5 })).toBe(false);
    expect(found("stays", { ...INITIAL, slope: 8, pad: true })).toBe(true);
    expect(found("stays", { ...INITIAL, slope: 9, pad: true })).toBe(false);
  });

  test("g sin θ holds for light wheels and breaks as they grow", () => {
    const [light, heavy] = survey(TROLLEY_WALK, INITIAL).stretches;
    expect([light!.holds, heavy!.holds]).toEqual([true, false]);
    expect(light!.to).toBeGreaterThan(TROLLEY_WALK.start);
    const drum = judge(TROLLEY_WALK, INITIAL, 60);
    expect(drum.gap).toBeLessThan(-0.2);
    expect(drum.matters.map((e) => e.id)).toEqual(["wheels"]);
    expect(drum.safe.map((e) => e.id)).toEqual(["rubbing"]);
  });
});
