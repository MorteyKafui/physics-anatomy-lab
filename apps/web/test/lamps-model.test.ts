import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf, workingOf } from "../src/app/simulations/lamps/happens";
import {
  CELL,
  CELLS,
  firstIn,
  INITIAL,
  joined,
  JOINS,
  LAMPS,
  lightOf,
  readingsOf,
  toggle,
  withLamps,
  type LampsState,
} from "../src/app/simulations/lamps/model";
import { LAMP_PUZZLES } from "../src/app/simulations/lamps/puzzles";
import { LAMPS_SIM } from "../src/app/simulations/lamps/sim";
import { LAMPS_WALK } from "../src/app/simulations/lamps/walk";

const found = (id: string, s: LampsState, before: readonly LampsState[] = [INITIAL]) =>
  LAMPS_SIM.prompts.find((p) => p.id === id)!.found(s, before, {});
const all: LampsState[] = [];
for (let cells = CELLS.min; cells <= CELLS.max; cells++)
  for (let lamps: number = LAMPS.min; lamps <= LAMPS.max; lamps++)
    for (const join of JOINS)
      for (const out of [[], [0], [lamps - 1], [0, 1, 2].slice(0, lamps)])
        for (const [open, inside] of [
          [false, CELL.fresh],
          [false, 5],
          [true, 1],
        ] as const)
          if (lamps === 3 || join === "series" || join === "parallel")
            all.push({ cells, lamps, join, out, open, inside, probe: open ? "battery" : "lamp" });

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

  test("the seven things to find are where they should be", () => {
    const row = { ...INITIAL, lamps: 2 };
    expect(found("row", row)).toBe(true);
    expect(found("row", row, [])).toBe(false);
    expect(found("side", row)).toBe(false);
    const side = joined(row, "parallel");
    expect(found("side", side)).toBe(true);
    expect(found("side", { ...side, cells: 2 })).toBe(false);
    expect(found("loop", toggle(row, 0))).toBe(true);
    expect(found("branch", toggle(row, 0))).toBe(false);
    expect(found("branch", toggle(side, 0))).toBe(true);
    expect(found("branch", toggle(toggle(side, 0), 1))).toBe(false);
    expect(found("half", { ...INITIAL, cells: 2 })).toBe(true);
    expect(found("half", { ...INITIAL, cells: 3 })).toBe(false);
    const mix = joined(INITIAL, "then");
    expect(found("mixed", mix)).toBe(true);
    expect(found("mixed", { ...mix, open: true })).toBe(false);
    const three = { ...side, lamps: 3 };
    expect(found("worn", { ...three, inside: 3 })).toBe(true);
    expect(found("worn", three)).toBe(false);
    // Its answer: well over half the current is left.
    const [four, two] = [4, 2].map((cells) => readingsOf({ ...INITIAL, cells }).main);
    expect(two! / four!).toBeGreaterThan(0.6);
  });

  test("a mixed circuit brings the third lamp, and loses its kind when one is taken away", () => {
    const mix = joined(INITIAL, "beside");
    expect(mix).toMatchObject({ lamps: 3, join: "beside" });
    expect(withLamps(mix, 2)).toMatchObject({ lamps: 2, join: "series" });
    expect(withLamps(joined({ ...INITIAL, lamps: 3 }, "parallel"), 2).join).toBe("parallel");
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

describe("what happens in each circuit", () => {
  /** Works a printed sum out, as a visitor with a calculator would. */
  const sum = (text: string) =>
    Function(`return ${text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`)() as number;

  test("the circuit left working is named, whatever is unscrewed", () => {
    const mix = joined(INITIAL, "then");
    const row = joined(INITIAL, "beside");
    const kinds = (s: LampsState) =>
      [[], [0], [1], [2], [1, 2], [0, 2]].map((out) => workingOf({ ...s, out }).kind);
    expect(kinds(mix)).toEqual(["then", "none", "series", "series", "none", "none"]);
    expect(kinds(row)).toEqual(["beside", "one", "one", "series", "none", "none"]);
    expect(workingOf({ ...row, out: [0] }).lamps).toEqual([2]);
    expect(workingOf({ ...mix, open: true }).kind).toBe("none");
  });

  test("every sum printed gives the number printed", () => {
    for (const s of all) {
      const h = happensOf(s);
      const name = JSON.stringify(s);
      expect(JSON.stringify(h), name).not.toMatch(/NaN|undefined|Infinity|\{[a-z]/);
      if (workingOf(s).kind === "none") {
        expect(h.formulas[0].worked, name).toBe(`V = ${(s.cells * 1.5).toFixed(2)} V`);
        continue;
      }
      expect(h.formulas).toHaveLength(3);
      for (const f of h.formulas) {
        const [, text, said, unit] = f.worked.match(/= (.*) = ([\d.]+) (Ω|A|W)$/)!;
        // The current is printed to a tenth of a milliamp, and what it is worked from to a tenth.
        const near = { Ω: 0.5, A: 1e-4, W: 1e-3 }[unit as "Ω" | "A" | "W"];
        expect(Math.abs(sum(text!) - Number(said)), `${name} ${f.worked}`).toBeLessThan(near);
      }
    }
  });

  test("what the words say of each circuit is so", () => {
    const light = (join: (typeof JOINS)[number], out: number[] = []) =>
      readingsOf({ ...joined({ ...INITIAL, lamps: 3 }, join), out }).light;
    const mix = light("then");
    expect(mix[0]!).toBeGreaterThan(2 * mix[1]!);
    expect(mix[1]!).toBeCloseTo(mix[2]!, 9);
    const row = light("beside");
    expect(row[2]!).toBeGreaterThan(row[0]!);
    // Two in series are dimmer than one alone, and in parallel hardly at all.
    expect(light("series")[0]!).toBeLessThan(light("parallel")[0]!);
    // One of the pair unscrewed: the other is brighter, the first dimmer, and the two alike.
    const without = light("then", [2]);
    expect(without[1]!).toBeGreaterThan(mix[1]!);
    expect(without[0]!).toBeLessThan(mix[0]!);
    expect(without[0]!).toBeCloseTo(without[1]!, 9);
  });

  test("the guesses' answers are what the bench then does", () => {
    const [brightest, without] = LAMP_PUZZLES;
    if (brightest?.kind !== "guess" || without?.kind !== "guess") throw new Error("two guesses");
    expect(readingsOf(brightest.from).main).toBeLessThan(1e-9);
    const { light } = readingsOf(brightest.to);
    expect(light.indexOf(Math.max(...light))).toBe(0);
    expect(readingsOf(without.to).light[1]!).toBeGreaterThan(readingsOf(without.from).light[1]!);
  });

  test("a worn battery is found from its meters as they are read, with any lamps", () => {
    const p = LAMP_PUZZLES[2]!;
    if (p.kind !== "hidden") throw new Error("the worn battery comes third");
    for (const r of p.secrets)
      for (const lamps of [1, 2, 3])
        for (const join of JOINS) {
          const s = joined({ ...p.start(r), lamps }, join);
          const emf = Number(readingsOf({ ...s, open: true }).battery.toFixed(2));
          const now = readingsOf(s);
          const amps = Number((now.main * 1e3).toFixed(0)) / 1000;
          const worked = (emf - Number(now.battery.toFixed(2))) / amps;
          expect(Math.abs(worked - r), `${r} ${lamps} ${join}`).toBeLessThan(p.within);
        }
  });
});

function link(s: LampsState) {
  return new URLSearchParams(LAMPS_SIM.encode(s)).toString();
}
