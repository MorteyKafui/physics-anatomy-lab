import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  CELLS,
  firstIn,
  INITIAL,
  LAMPS,
  lightOf,
  readingsOf,
  toggle,
  withLamps,
  type LampsState,
} from "../src/app/simulations/lamps/model";
import { LAMPS_SIM } from "../src/app/simulations/lamps/sim";
import { LAMPS_WALK } from "../src/app/simulations/lamps/walk";

const found = (id: string, s: LampsState, before: readonly LampsState[] = [INITIAL]) =>
  LAMPS_SIM.prompts.find((p) => p.id === id)!.found(s, before, {});
const all: LampsState[] = [];
for (let cells = CELLS.min; cells <= CELLS.max; cells++)
  for (let lamps = LAMPS.min; lamps <= LAMPS.max; lamps++)
    for (const parallel of [false, true])
      for (const out of [[], [0], [0, 1, 2].slice(0, lamps)])
        all.push({ cells, lamps, parallel, out });

describe("the lamps' numbers", () => {
  test("one lamp on four cells is nearly at its label's 6 V and 60 mA", () => {
    const r = readingsOf(INITIAL);
    expect(r.each[0]!.volts).toBeCloseTo(5.94, 2);
    expect(r.main * 1e3).toBeCloseTo(59.7, 1);
    expect(lightOf(INITIAL)).toBeGreaterThan(0.95);
  });

  test("no lamp is ever pushed past its label", () => {
    for (const s of all)
      for (const e of readingsOf(s).each) if (e.current) expect(e.volts).toBeLessThan(6);
  });

  test("whatever is joined or unscrewed, nothing reads NaN", () => {
    for (const s of all) {
      const words = [
        LAMPS_SIM.watch(s).value,
        LAMPS_SIM.readout(s),
        ...LAMPS_SIM.readings(s).map((r) => r.value),
        ...LAMPS_SIM.graphs.map((g) => g.label(s)),
      ];
      for (const w of words) expect(w, JSON.stringify(s)).not.toMatch(/NaN|undefined|Infinity/);
      expect(LAMPS_SIM.same(LAMPS_SIM.decode(link(s), INITIAL), s)).toBe(true);
    }
  });

  test("a lamp taken away is not left unscrewed for when it comes back", () => {
    const s = toggle({ ...INITIAL, lamps: 3 }, 2);
    expect(s.out).toEqual([2]);
    expect(withLamps(withLamps(s, 2), 3).out).toEqual([]);
    expect(toggle(s, 2).out).toEqual([]);
    expect(firstIn({ ...INITIAL, lamps: 2, out: [0] })).toBe(1);
    expect(firstIn({ ...INITIAL, out: [0] })).toBeUndefined();
  });

  test("the five things to find are where they should be", () => {
    const row = { ...INITIAL, lamps: 2 };
    expect(found("row", row)).toBe(true);
    expect(found("row", row, [])).toBe(false);
    expect(found("side", row)).toBe(false);
    const side = { ...row, parallel: true };
    expect(found("side", side)).toBe(true);
    expect(found("side", { ...side, cells: 2 })).toBe(false);
    expect(found("loop", toggle(row, 0))).toBe(true);
    expect(found("branch", toggle(row, 0))).toBe(false);
    expect(found("branch", toggle(side, 0))).toBe(true);
    expect(found("branch", toggle(toggle(side, 0), 1))).toBe(false);
    expect(found("half", { ...INITIAL, cells: 2 })).toBe(true);
    expect(found("half", { ...INITIAL, cells: 3 })).toBe(false);
    // Its answer: well over half the current is left.
    const [four, two] = [4, 2].map((cells) => readingsOf({ ...INITIAL, cells }).main);
    expect(two! / four!).toBeGreaterThan(0.6);
  });

  test("Ohm's law holds at the label's volts and breaks a little below them", () => {
    const [low, high] = survey(LAMPS_WALK, INITIAL).stretches;
    expect([low!.holds, high!.holds]).toEqual([false, true]);
    expect(low!.to).toBeGreaterThan(5);
    const dim = judge(LAMPS_WALK, INITIAL, 2);
    expect(dim.gap).toBeGreaterThan(5);
    expect(dim.matters.map((e) => e.id)).toEqual(["cooler"]);
    expect(dim.safe.map((e) => e.id)).toEqual(["room"]);
  });
});

function link(s: LampsState) {
  return new URLSearchParams(LAMPS_SIM.encode(s)).toString();
}
