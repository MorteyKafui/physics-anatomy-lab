import { describe, expect, test } from "bun:test";
import { topOf } from "../src/app/simulations/_screen/types";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  endOf,
  INITIAL,
  LEFT_SPEED,
  MASS,
  momentOf,
  partingOf,
  readingsOf,
  RIGHT_SPEED,
  runOf,
  spanOf,
  swapOf,
  type CollisionState,
} from "../src/app/simulations/collisions/model";
import { COLLISIONS } from "../src/app/simulations/collisions/sim";
import { COLLISION_WALK } from "../src/app/simulations/collisions/walk";

const sim = COLLISIONS;
const run = sim.run!;
const found = (id: string, s: CollisionState, before: readonly CollisionState[] = [INITIAL]) =>
  sim.prompts.find((p) => p.id === id)!.found(s, before, {});
const all: CollisionState[] = [MASS.min, 300, MASS.max].flatMap((left) =>
  [MASS.min, MASS.max].flatMap((right) =>
    [LEFT_SPEED.min, 0.6, LEFT_SPEED.max].flatMap((leftSpeed) =>
      [RIGHT_SPEED.min, -0.2, 0, 0.15, RIGHT_SPEED.max].flatMap((rightSpeed) =>
        (["spring", "rubber", "velcro"] as const).map((bumper) => ({
          left,
          right,
          leftSpeed,
          rightSpeed,
          bumper,
        })),
      ),
    ),
  ),
);

describe("the gliders' numbers", () => {
  test("whatever is set, momentum comes through the bump, and moving energy is never made", () => {
    for (const s of all) {
      const r = readingsOf(s);
      const name = JSON.stringify(s);
      expect(Math.abs(r.momentum[1] - r.momentum[0]), name).toBeLessThan(1e-12);
      expect(r.kept, name).toBeLessThanOrEqual(1 + 1e-12);
      const [lost, gained] = swapOf(s);
      expect(gained, name).toBeCloseTo(lost, 12);
      const [closing, parting] = partingOf(s);
      const back = { spring: 0.97, rubber: 0.5, velcro: 0 }[s.bumper];
      expect(parting, name).toBeCloseTo(back * closing, 12);
    }
  });

  test("whatever is set, every graph holds the whole run and nothing reads NaN", () => {
    for (const s of all) {
      const name = JSON.stringify(s);
      expect(endOf(s), name).toBeLessThan(12);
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
        for (let i = 0; i <= 40; i++)
          for (const line of track.lines) {
            const v = line.at(s, Math.min(endOf(s), (endOf(s) * i) / 40));
            expect(v >= lo - 1e-9 && v <= hi + 1e-9, `${track.id} ${v} ${name}`).toBe(true);
          }
      }
      for (const g of sim.graphs) {
        const [x, y] = g.point(s);
        expect(
          x >= 0 && x <= g.xMax && y >= 0 && y <= topOf(g, s),
          `${g.id} ${x} ${y} ${name}`,
        ).toBe(true);
      }
      expect(sim.same(sim.decode(new URLSearchParams(sim.encode(s)).toString(), INITIAL), s)).toBe(
        true,
      );
    }
  });

  test("the gliders never pass through each other or the ends of the track", () => {
    for (const s of all)
      for (let i = 0; i <= 40; i++) {
        const { x } = runOf(s).at((endOf(s) * i) / 40);
        expect(x[1] - x[0], JSON.stringify(s)).toBeGreaterThan(0.16 - 1e-9);
        expect(x[0] > 0.08 - 1e-9 && x[1] < 1.92 + 1e-9, JSON.stringify(s)).toBe(true);
      }
    expect(momentOf(INITIAL, runOf(INITIAL).ends + 0.01)).toBeUndefined();
  });

  test("the four things to find are where they should be, and not before", () => {
    for (const { id } of sim.prompts.filter((p) => p.id !== "walk"))
      expect(found(id, INITIAL), id).toBe(false);
    expect(found("swap", { ...INITIAL, left: 200 })).toBe(true);
    expect(found("swap", { ...INITIAL, left: 200, bumper: "rubber" })).toBe(false);
    expect(found("back", { ...INITIAL, left: 200, right: 600 })).toBe(true);
    expect(found("stick", { ...INITIAL, bumper: "velcro" })).toBe(true);
    expect(found("stick", { ...INITIAL, bumper: "velcro", rightSpeed: 0.8 })).toBe(false);
    const stop = { ...INITIAL, bumper: "velcro", rightSpeed: -0.8 } as const;
    expect(found("stop", stop)).toBe(true);
    expect(readingsOf(stop).outcome).toBe("stopped");
    expect(found("stop", { ...stop, rightSpeed: -0.75 })).toBe(false);
  });

  test("momentum is kept on a level track, and not on one that slopes", () => {
    const [level, tilted] = survey(COLLISION_WALK, INITIAL).stretches;
    expect([level!.holds, tilted!.holds]).toEqual([true, false]);
    const steep = judge(COLLISION_WALK, INITIAL, 5);
    expect(steep.gap).toBeGreaterThan(0.02);
    expect(steep.matters.map((e) => e.id)).toEqual(["slope"]);
    expect(steep.safe.map((e) => e.id)).toEqual(["drag"]);
  });
});
