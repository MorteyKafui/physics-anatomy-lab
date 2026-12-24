import { describe, expect, test } from "bun:test";
import { topOf } from "../src/app/simulations/_screen/types";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import { COLLISION_CASES, happensOf, kindOf } from "../src/app/simulations/collisions/cases";
import {
  centreAt,
  endOf,
  INITIAL,
  LEFT_SPEED,
  MASS,
  momentOf,
  partingOf,
  pushOf,
  readingsOf,
  RIGHT_SPEED,
  runOf,
  spanOf,
  swapOf,
  type CollisionState,
} from "../src/app/simulations/collisions/model";
import { COLLISION_PUZZLES } from "../src/app/simulations/collisions/puzzles";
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
        (["spring", "rubber", "velcro", "thread"] as const).map((bumper) => ({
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
      const back = { spring: 0.97, rubber: 0.5, velcro: 0, thread: 0 }[s.bumper];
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

  test("the five things to find are where they should be, and not before", () => {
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

  test("tied over a squeezed spring they leave with equal and opposite momenta, the lighter faster", () => {
    const s = { ...INITIAL, left: 600, right: 200, bumper: "thread" } as const;
    const { after, momentum, kept, outcome } = readingsOf(s);
    expect(outcome).toBe("apart");
    expect(momentum[1]).toBeCloseTo(0, 12);
    expect(-after[1] / after[0]).toBeCloseTo(3, 9);
    expect(kept).toBeCloseTo(1, 9);
    expect(found("apart", s)).toBe(true);
    expect(found("apart", { ...s, left: 200 })).toBe(false);
  });

  test("the push hands over just the momentum that changes hands, in a time that fits the graph", () => {
    for (const s of all) {
      const push = pushOf(s);
      const name = JSON.stringify(s);
      if (!push) expect(readingsOf(s).outcome, name).toBe("missed");
      else {
        expect(push.impulse, name).toBeCloseTo(swapOf(s)[1], 9);
        expect(push.lasts, name).toBeLessThan(0.06);
        // How far the bumpers are squeezed: no further than there is of them, 2 cm on each.
        const stiff = { spring: 2000, rubber: 20_000, velcro: 8000, thread: 300 }[s.bumper];
        expect(push.most / stiff, name).toBeLessThan(0.04);
      }
    }
  });

  test("where the two balance moves steadily all through", () => {
    for (const s of [
      INITIAL,
      { ...INITIAL, rightSpeed: -0.6 },
      { ...INITIAL, bumper: "velcro" as const },
    ]) {
      const meets = runOf(s).meets!;
      const speed = (a: number, b: number) => (centreAt(s, b) - centreAt(s, a)) / (b - a);
      // The air's drag takes a percent or two.
      expect(Math.abs(speed(meets - 0.3, meets) - speed(meets, meets + 0.3))).toBeLessThan(0.006);
    }
  });

  test("each named collision is the one it says, from any set-up", () => {
    for (const s of all.filter((_, i) => i % 7 === 0))
      for (const o of COLLISION_CASES.options) {
        const to = o.set(s);
        expect(kindOf(to), `${o.id} ${JSON.stringify(s)}`).toBe(o.id as never);
        expect(readingsOf(to).outcome).not.toBe("missed");
      }
  });

  test("every sum printed gives the number printed", () => {
    let sums = 0;
    const apart: string[] = [];
    for (const s of all) {
      const h = happensOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity/);
      const said = h.formulas
        .filter((f) => f.formula.startsWith("p"))
        .map((f) => f.worked.split(" = ").at(-1));
      if (said.length === 2 && said[0] !== said[1]) apart.push(JSON.stringify([s, said]));
      for (const { worked } of h.formulas) {
        const [, sum, said] = /^\S+ = (.+) = (−?[\d.]+)(?: .*)?$/.exec(worked)!;
        const code = sum!
          .replaceAll("−", "-")
          .replaceAll("×", "*")
          .replaceAll("÷", "/")
          .replaceAll("²", "**2")
          .replaceAll("½", "0.5")
          // A power is of what is in the brackets, or of a plain number.
          .replace(/(-?[\d.]+)\*\*2/g, "($1)**2");
        const value = new Function(`return ${code}`)() as number;
        const places = said!.split(".")[1]?.length ?? 0;
        const least = worked.startsWith("p") ? 3 : worked.startsWith("E") ? 4 : places;
        expect(Math.abs(value - Number(said!.replace("−", "-"))), worked).toBeLessThanOrEqual(
          0.5 * 10 ** -least + 1e-9,
        );
        sums++;
      }
    }
    expect(sums).toBeGreaterThan(800);
    // And the momentum printed before is the momentum printed after.
    expect(apart).toEqual([]);
  });

  test("what is in the box can be weighed from speeds read to a hundredth", () => {
    const [p] = COLLISION_PUZZLES;
    if (p?.kind !== "hidden") throw new Error("it is hidden");
    for (const secret of p.secrets) {
      const { before, after } = readingsOf(p.start(secret));
      const near = (v: number) => Math.round(v * 100) / 100;
      const g = ((0.4 * (near(before[0]) - near(after[0]))) / near(after[1])) * 1000;
      expect(Math.abs(g - secret), String(secret)).toBeLessThanOrEqual(p.within);
    }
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
