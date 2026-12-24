import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { judge, survey, type Walk } from "../src/app/simulations/_screen/walk";
import { FLASK_WALK } from "../src/app/simulations/helmholtz-resonator/walk";
import {
  INITIAL as FLASK,
  TEMPERATURE,
  WATER,
} from "../src/app/simulations/helmholtz-resonator/model";
import { TUBE_WALK } from "../src/app/simulations/resonance-tube/walk";
import { FORKS, INITIAL as TUBE } from "../src/app/simulations/resonance-tube/model";
import { STRING_WALK } from "../src/app/simulations/vibrating-string/walk";
import {
  INITIAL as OPENING,
  LENGTH,
  LOAD,
  WIRES,
} from "../src/app/simulations/vibrating-string/model";

// The board's string: 39 cm between the bridges, in tune with the 256 Hz fork.
const STRING = { ...OPENING, length: 39 };

// "Where the model breaks" (ModelBreaks board): every simulation declares a walk from where its
// formula holds to where it fails. A simulation added without one fails here.
const SIMS = join(import.meta.dir, "../src/app/simulations");
const sims = readdirSync(SIMS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(SIMS, d.name, "page.tsx")))
  .map((d) => d.name);

test("the simulations are found", () => expect(sims.length).toBeGreaterThanOrEqual(3));

for (const id of sims)
  test(`${id} has a walk that starts, holds somewhere and breaks somewhere`, async () => {
    expect(existsSync(join(SIMS, id, "walk.ts"))).toBe(true);
    expect(readFileSync(join(SIMS, id, "sim.tsx"), "utf8")).toMatch(
      /^ {2,4}walk: (\w+ \? [A-Z_]+ : )?[A-Z_]+,$/m,
    );
    const { INITIAL } = await import(join(SIMS, id, "model.ts"));
    const [walk] = Object.values(await import(join(SIMS, id, "walk.ts"))) as [Walk<unknown>];
    const { min, max } = walk.spec;
    expect(walk.start).toBeGreaterThanOrEqual(min);
    expect(walk.start).toBeLessThanOrEqual(max);
    const { stretches } = survey(walk, INITIAL);
    expect(stretches.map((s) => s.holds).sort()).toEqual([false, true]);
    // What the lists say agrees with the verdict: where the formula breaks, something is new.
    for (const x of [min, walk.start, max]) {
      const now = judge(walk, INITIAL, x);
      expect(now.matters.length + now.safe.length).toBe(now.effects.length);
      expect(now.matters.length > 0).toBe(!now.holds);
    }
  });

describe("the board's numbers, from the model", () => {
  const edge = <S>(walk: Walk<S>, s: S) => survey(walk, s).stretches[0]!.to;

  test("the string: past a 0.8 mm swing; at 3 mm the note is 8.81 Hz sharp", () => {
    expect(edge(STRING_WALK, STRING)).toBeCloseTo(0.793, 2);
    const now = judge(STRING_WALK, STRING, 3);
    expect(now.formula).toBeCloseTo(256.04, 2);
    expect(now.gap).toBeCloseTo(8.81, 2);
    expect(now.matters.map((e) => e.id)).toEqual(["stretch"]);
    expect(now.safe.map((e) => e.id)).toEqual(["stiffness", "damping"]);
  });

  test("the tube: below 2.5 cm; at 1 cm L₁ is 2.5 mm short", () => {
    expect(edge(TUBE_WALK, TUBE)).toBeCloseTo(2.48, 1);
    expect(judge(TUBE_WALK, TUBE, 1).gap).toBeCloseTo(-2.48, 2);
    expect(judge(TUBE_WALK, TUBE, TUBE_WALK.start).holds).toBe(true);
  });

  test("the flask: past 1.3 cm; its own neck is 3.39 Hz out", () => {
    expect(edge(FLASK_WALK, FLASK)).toBeCloseTo(1.256, 2);
    expect(judge(FLASK_WALK, FLASK, FLASK_WALK.start).gap).toBeCloseTo(-3.39, 2);
  });
});

test("every set-up the bench can make gives numbers, all along the walk", () => {
  const sound = <S>(walk: Walk<S>, s: S) => {
    for (const x of [walk.spec.min, walk.start, walk.spec.max]) {
      const now = judge(walk, s, x);
      expect(Number.isFinite(now.gap)).toBe(true);
      expect(now.formula).toBeGreaterThan(0);
      for (const e of now.effects) expect(e.words()).not.toMatch(/NaN|Infinity|undefined|[{}]/);
    }
    const { stretches } = survey(walk, s);
    expect(stretches.length).toBeLessThanOrEqual(2);
    expect(stretches[0]!.from).toBe(walk.spec.min);
    expect(stretches.at(-1)!.to).toBe(walk.spec.max);
  };
  for (const load of [LOAD.min, LOAD.max])
    for (const length of [LENGTH.min, LENGTH.max])
      for (const wire of WIRES) sound(STRING_WALK, { ...STRING, load, length, wire: wire.id });
  for (const fork of FORKS)
    for (const temperature of [TEMPERATURE.min, TEMPERATURE.max])
      sound(TUBE_WALK, { ...TUBE, fork, temperature });
  for (const water of [WATER.min, WATER.max])
    for (const temperature of [TEMPERATURE.min, TEMPERATURE.max])
      sound(FLASK_WALK, { ...FLASK, water, temperature });
});
