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
  SURFACES,
  type TrolleyState,
} from "../src/app/simulations/trolley-on-a-ramp/model";
import {
  doingOf,
  forcesOf,
  happensOf,
  putAt,
  WAYS,
} from "../src/app/simulations/trolley-on-a-ramp/cases";
import { sameGraph, TROLLEY_PUZZLES } from "../src/app/simulations/trolley-on-a-ramp/puzzles";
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
        SURFACES.map((surface) => ({ slope, start, push, load, surface })),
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
    expect(readingsOf({ ...INITIAL, slope: 12, surface: "felt" }).acceleration).toBeCloseTo(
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
    const held = { ...INITIAL, slope: 7, surface: "felt" } as const;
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
    expect(found("stays", { ...INITIAL, slope: 8, surface: "felt" })).toBe(true);
    expect(found("stays", { ...INITIAL, slope: 9, surface: "felt" })).toBe(false);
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

describe("what the trolley does, and its forces", () => {
  const sum = (text: string) =>
    Function(
      `return ${text.replace(/√/g, "Math.sqrt").replace(/²/g, "**2").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`,
    )() as number;

  test("each case is reached from any set-up, and never by a steeper ramp", () => {
    for (const s of all)
      for (const way of WAYS) {
        const to = putAt(s, way);
        expect(doingOf(to), `${way} from ${JSON.stringify(s)}`).toBe(way);
        expect(to.slope).toBeLessThanOrEqual(s.slope);
        // It is a set-up its own controls can make.
        expect(
          sim.same(sim.decode(new URLSearchParams(sim.encode(to)).toString(), INITIAL), to),
        ).toBe(true);
      }
  });

  test("every sum printed gives the number printed", () => {
    for (const s of all) {
      const h = happensOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]/);
      for (const f of h.formulas) {
        const m = f.worked.match(/= (.*) = ([\d.]+) (N|m\/s²|m\/s|m)$/);
        if (!m) continue; // Friction that only matches the pull is given, not worked out.
        const [, text, said, unit] = m;
        const near = unit === "m" ? 0.03 * Number(said) + 0.01 : unit === "N" ? 0.0011 : 0.03;
        expect(
          Math.abs(sum(text!) - Number(said)),
          `${JSON.stringify(s)} ${f.worked}`,
        ).toBeLessThan(near);
      }
    }
  });

  test("friction is against the motion both ways, and three times the load holds as well", () => {
    const wood = { ...INITIAL, surface: "wood", slope: 18 } as const;
    expect(forcesOf(wood, "down").friction).toBeLessThan(0);
    expect(forcesOf(wood, "up").friction).toBeGreaterThan(0);
    const p = TROLLEY_PUZZLES[1]!;
    if (p.kind !== "guess") throw new Error("the guess comes second");
    expect([doingOf(p.from), doingOf(p.to)]).toEqual(["held", "held"]);
    expect(forcesOf(p.to, "still").most / forcesOf(p.from, "still").most).toBeCloseTo(3, 12);
  });

  test("wood holds up to where tan θ is its μ, and rubber on any slope of this ramp", () => {
    expect(readingsOf({ ...INITIAL, surface: "wood", slope: 16.5 }).stays).toBe(true);
    expect(readingsOf({ ...INITIAL, surface: "wood", slope: 17 }).stays).toBe(false);
    expect(found("grip", { ...INITIAL, surface: "wood", slope: 16.5 })).toBe(true);
    expect(found("grip", { ...INITIAL, surface: "wood", slope: 16 })).toBe(false);
    expect(readingsOf({ ...INITIAL, surface: "rubber", slope: SLOPE.max }).stays).toBe(true);
  });

  test("a graph is matched by any set-up that draws it, and by no neighbour that does not", () => {
    const p = TROLLEY_PUZZLES[0]!;
    if (p.kind !== "match") throw new Error("the match comes first");
    for (const target of p.targets) {
      expect(sameGraph({ ...target, load: 1000 }, target)).toBe(true);
      for (const by of [-1, 1]) {
        expect(p.near({ ...target, slope: target.slope + by }, target)).toBe(false);
        if (target.push)
          expect(p.near({ ...target, push: target.push + 0.2 * by }, target)).toBe(false);
      }
      expect(p.near({ ...target, start: target.start + 20 }, target)).toBe(false);
    }
    // Felt on a steeper ramp can gather speed just as wheels do on a gentle one.
    const felt = { ...INITIAL, surface: "felt", slope: 15 } as const;
    const twin = [8, 8.5, 9].map((slope) => ({ ...INITIAL, slope }));
    expect(twin.some((s) => sameGraph(s, felt))).toBe(true);
  });

  test("an old link that said pad=1 still opens on felt", () => {
    expect(sim.decode("deg=8&from=30&push=0.0&load=0&pad=1", INITIAL).surface).toBe("felt");
    expect(sim.decode("under=wood", INITIAL).surface).toBe("wood");
    expect(sim.decode("under=glue", INITIAL).surface).toBe("wheels");
  });
});
