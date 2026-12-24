import { describe, expect, test } from "bun:test";
import { topOf } from "../src/app/simulations/_screen/types";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  endOf,
  G,
  HANGING,
  INITIAL,
  INITIAL_PULLED,
  LOAD,
  momentOf,
  PUSH,
  readingsOf,
  runOf,
  SLOPE,
  spanOf,
  START,
  START_PULLED,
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
import {
  forceLine,
  happensPulled,
  massLine,
  pulledRunOf,
  pulledWay,
  totalOf,
  withPull,
} from "../src/app/simulations/trolley-on-a-ramp/pulled";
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
        SURFACES.map((surface) => ({ ...INITIAL, slope, start, push, load, surface })),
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

describe("pulled along by a hanging mass", () => {
  const form = sim.forms!.of(INITIAL_PULLED);
  const every: TrolleyState[] = [HANGING.min, 100, HANGING.max].flatMap((hanging) =>
    [START_PULLED.min, 30, START_PULLED.max].flatMap((start) =>
      [LOAD.min, LOAD.max].flatMap((load) =>
        SURFACES.map((surface) => ({ ...INITIAL_PULLED, hanging, start, load, surface })),
      ),
    ),
  );
  const work = (sum: string) =>
    Number(
      new Function(`return ${sum.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`)(),
    );

  test("moving a disc over changes the force and nothing else", () => {
    const [a, b] = [100, 200].map((hanging) => ({ ...INITIAL_PULLED, hanging })) as [
      TrolleyState,
      TrolleyState,
    ];
    expect(totalOf(a)).toBeCloseTo(0.8, 12);
    expect(totalOf(b)).toBe(totalOf(a));
    // Twice, but for the little that rubs.
    const ratio = withPull(b).acceleration / withPull(a).acceleration;
    expect(ratio).toBeGreaterThan(2);
    expect(ratio).toBeLessThan(2.05);
    expect(withPull(a).tension).toBeLessThan(withPull(a).force);
  });

  test("whatever is set, each graph holds the run, the sums are right and links open on it", () => {
    let sums = 0;
    const did = new Set<string>();
    for (const s of every) {
      expect(sim.forms!.of(s)).toBe(form);
      const run = pulledRunOf(s);
      did.add(pulledWay(s, run.ends + 1));
      const end = form.run!.ends!.at(s);
      for (const track of form.run!.tracks) {
        const [lo, hi] = track.range(s);
        for (const line of track.lines)
          for (const share of [0, 0.3, 0.7, 0.999]) {
            const y = line.at(s, end * share);
            expect(y >= lo && y <= hi, `${track.id} ${y} in ${lo} to ${hi}`).toBe(true);
          }
        expect(track.label(s)).not.toMatch(/NaN|undefined|\{/);
      }
      expect(form.run!.ends!.said(s)).not.toMatch(/NaN|undefined|\{/);
      for (const g of form.graphs) {
        const [x, y] = g.point(s);
        expect(x <= g.xMax && y >= 0 && y <= topOf(g, s), `${g.id} ${x} ${y}`).toBe(true);
      }
      for (const f of happensPulled(s).formulas) {
        const [, sum, answer] = f.worked.split(" = ") as [string, string, string];
        const places = answer.split(" ")[0]!.split(".")[1]!.length;
        // Worked from the numbers printed, each to its last figure.
        expect(Math.abs(work(sum) - parseFloat(answer)), f.worked).toBeLessThanOrEqual(
          0.5000001 / 10 ** places + 0.0025 * (places === 3 ? 1 : 0) + parseFloat(answer) * 1e-3,
        );
        sums++;
      }
      const link = new URLSearchParams(form.encode(s)).toString();
      expect(form.same(form.decode(link, INITIAL), s)).toBe(true);
    }
    expect(sums).toBe(198);
    expect(did).toEqual(new Set(["still", "stopped", "coasts"]));
  });

  test("both graphs' lines go through the bench's own point", () => {
    for (const s of every)
      for (const [line, x, y] of [
        [forceLine(s), withPull(s).force, withPull(s).acceleration],
        [massLine(s), 1 / totalOf(s), withPull(s).acceleration],
      ] as const) {
        const i = line.findIndex(([v]) => v >= x - 1e-9);
        const [[x0, y0], [x1, y1]] = [line[Math.max(0, i - 1)]!, line[Math.max(1, i)]!];
        expect(Math.abs(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - y)).toBeLessThan(0.02);
      }
  });

  test("the parcel's mass comes from what is said as the hanging mass lands", () => {
    const parcel = TROLLEY_PUZZLES.find((p) => p.id === "parcel");
    if (parcel?.kind !== "hidden") throw new Error("the parcel is hidden");
    const [, F, , away] = /= ([\d.]+) × time ÷ speed(.*)take ([\d.]+) away/.exec(
      parcel.hints.at(-1)!,
    )!;
    for (const secret of parcel.secrets)
      for (const start of [START_PULLED.min, 30, 50]) {
        const s = { ...parcel.start(secret), start };
        const [, t, v] = /after ([\d.]+) s, with the trolley at ([\d.]+) m\/s/.exec(
          form.run!.ends!.said(s),
        )!;
        const said = (Number(F) * Number(t)) / Number(v) - Number(away);
        expect(isRight(said * 1000, secret, parcel.within), `${said} for ${secret}`).toBe(true);
        const [, sum, all] = /^(.*) = ([\d.]+) kg/.exec(parcel.why(s))!;
        expect(Math.abs(work(sum!) - Number(all))).toBeLessThanOrEqual(0.0051);
      }
  });

  test("the quick way, mg ÷ M, is good for a small mass and breaks as more hangs", () => {
    const { walk } = form;
    const [small, big] = [walk.at(INITIAL_PULLED, 10), walk.at(INITIAL_PULLED, 1000)];
    expect(small.formula - small.full).toBeLessThan(0.05);
    expect(big.formula).toBeGreaterThan(G);
    expect(big.full).toBeLessThan(G);
  });

  test("its three things to find", () => {
    const find = (id: string, s: TrolleyState, before = [INITIAL_PULLED]) =>
      form.prompts.find((p) => p.id === id)!.found(s, before, {});
    expect(find("force", { ...INITIAL_PULLED, hanging: 200 })).toBe(true);
    expect(find("force", { ...INITIAL_PULLED, hanging: 200, load: 250 })).toBe(false);
    expect(find("mass", { ...INITIAL_PULLED, load: 1000 })).toBe(true);
    expect(find("mass", { ...INITIAL_PULLED, load: 250 })).toBe(false);
    expect(find("stops", { ...INITIAL_PULLED, surface: "felt", hanging: 150 })).toBe(true);
    expect(find("stops", INITIAL_PULLED)).toBe(false);
  });
});
