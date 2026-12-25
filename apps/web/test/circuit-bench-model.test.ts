import { describe, expect, test } from "bun:test";
import { GAPS, gapToward, placeOf } from "@pa/apparatus/circuit-bench";

import { battery, happensOf, joinOf } from "../src/app/simulations/circuit-bench/happens";
import {
  alter,
  ampsText,
  cellsLeft,
  changed,
  clear,
  flip,
  INITIAL,
  lay,
  meterOut,
  piecesOf,
  press,
  put,
  readBoard,
  remove,
  sharedVolts,
  shownOf,
  situationOf,
  START_IDS,
  startOf,
  STARTS,
  undo,
  withOhms,
  writeBoard,
  type BenchState,
} from "../src/app/simulations/circuit-bench/model";
import { CIRCUIT_PUZZLES } from "../src/app/simulations/circuit-bench/puzzles";
import { CIRCUIT_BENCH_SIM } from "../src/app/simulations/circuit-bench/sim";

const on = (text: string, more: Partial<BenchState> = {}): BenchState => ({
  ...INITIAL,
  parts: readBoard(text),
  pick: null,
  ...more,
});
const amps = (s: BenchState, gap: string) => Math.abs(shownOf(s).each[gap]!.amps);

describe("the board", () => {
  test("has 31 gaps, each between two neighbouring posts, and the arrow keys reach every one", () => {
    expect(GAPS.length).toBe(31);
    expect(new Set(GAPS.map((g) => `${placeOf(g).a} ${placeOf(g).b}`)).size).toBe(31);
    const reached = new Set(["h12"]);
    for (const g of reached)
      for (const way of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        reached.add(gapToward(g, way));
    expect(reached.size).toBe(31);
  });

  test("is written as text and read back, and what is not a part in a gap is left out", () => {
    const all = "h00c-v00l-h10C-v10b-h20s-v20S-h30a-v30f-v40F-h01t-h11p-h21r470-h31v35";
    expect(writeBoard(readBoard(all)).split("-").sort()).toEqual(all.split("-").sort());
    expect(readBoard("h99c-h00x-h00r-hello-h00c5")).toEqual({});
    expect(readBoard("h00r99999").h00!.ohms).toBe(10_000);
    const seven = readBoard("h00c-h10c-h20c-h30c-h01c-h11c-h21c");
    expect(Object.keys(seven).length).toBe(6);
  });

  test("a part goes into an empty gap and nowhere else, and the box has six cells", () => {
    let s: BenchState = { ...on(""), hold: "lamp" };
    s = press(s, "h00");
    expect([s.parts.h00!.kind, s.pick, s.hold]).toEqual(["lamp", "h00", null]);
    expect(put(s, "cell", "h00")).toBe(s);
    // Wires are put down one after another.
    expect(press({ ...s, hold: "link" }, "h10").hold).toBe("link");
    const full = on("h00c-h10c-h20c-h30c-h01c-h11c");
    expect(cellsLeft(full)).toBe(0);
    expect(put(full, "cell", "h21")).toBe(full);
  });

  test("Undo goes back one board at a time, and Clear can be undone", () => {
    const one = remove(INITIAL, "h12");
    const none = clear(one);
    expect(none.parts).toEqual({});
    expect(undo(none).parts).toEqual(one.parts);
    expect(undo(undo(none)).parts).toEqual(INITIAL.parts);
    expect(undo(INITIAL)).toBe(INITIAL);
  });
});

describe("what a circuit does", () => {
  test("one lamp on four cells: 60 mA all round, and nothing at all with the switch open", () => {
    for (const g of ["h00", "v01", "h12", "h22", "v41"])
      expect(amps(INITIAL, g)).toBeCloseTo(shownOf(INITIAL).main, 9);
    expect(ampsText(shownOf(INITIAL).main)).toBe("60 mA");
    const open = flip(INITIAL);
    expect(shownOf(open).main).toBe(0);
    expect(situationOf(open)).toBe("switch");
  });

  test("in series lamps share the volts; in parallel each has them all", () => {
    const [a, b] = ["h02", "h12"].map((g) => Math.abs(shownOf(STARTS.series).each[g]!.volts));
    expect(a).toBeCloseTo(b!, 9);
    expect(a! + b!).toBeCloseTo(6 - shownOf(STARTS.series).main * 1.23, 2);
    const two = shownOf(STARTS.parallel);
    expect(Math.abs(two.each.h12!.volts)).toBeGreaterThan(5.8);
    expect(amps(STARTS.parallel, "h12") + amps(STARTS.parallel, "h13")).toBeCloseTo(two.main, 9);
  });

  test("a short circuit gives nearly E ÷ r, and an ammeter across a lamp is almost one", () => {
    expect(shownOf(STARTS.short).main).toBeGreaterThan(5.5);
    expect(shownOf(STARTS.short).main).toBeLessThan(6);
    expect(situationOf(STARTS.short)).toBe("short");
    expect(situationOf(STARTS.wrong)).toBe("short");
  });

  test("a fuse melts in a short circuit and says what it carried; a new one can be fitted", () => {
    const fused = changed(INITIAL, {
      ...INITIAL.parts,
      v00: { ...INITIAL.parts.v00!, kind: "fuse" },
    });
    expect(fused.melted).toBeNull();
    const shorted = changed(fused, readBoard(`${writeBoard(fused.parts)}-h01l-h11l-h21l-h31l`));
    expect(shorted.melted).toBeGreaterThan(4);
    expect([shorted.parts.v00!.blown, situationOf(shorted)]).toEqual([true, "blown"]);
    const cured = alter(remove(shorted, "h11"), "v00", { blown: false });
    expect(situationOf(cured)).toBe("flows");
  });

  test("a link to a board whose fuse would melt opens with it melted", () => {
    const text = "h00c-h10c-v00f-v20l-h01l-h11l";
    const s = CIRCUIT_BENCH_SIM.decode(`on=${text}`, INITIAL);
    expect(s.parts.v00!.blown).toBe(true);
    expect(s.past).toEqual([]);
  });

  test("says why nothing flows", () => {
    const loop = (own: string) => on(`h00c-v00l-v10l-h01${own}`);
    expect(situationOf(on(""))).toBe("empty");
    expect(situationOf(on("h00b"))).toBe("noCell");
    expect(situationOf(loop("p"))).toBe("plastic");
    expect(situationOf(loop("t"))).toBe("short");
    expect(situationOf(loop("F"))).toBe("blown");
    expect(situationOf(on("h00c-v00l-h01b"))).toBe("noLoop");
  });

  test("the voltmeter reads what it is across, and a needle one halves a share of 10 kΩ", () => {
    const s = meterOut(INITIAL);
    expect(shownOf(s).volts).toBeCloseTo(Math.abs(shownOf(INITIAL).each.h12!.volts), 5);
    expect(meterOut(s).probes).toBeNull();
    // 10 kΩ beside 10 kΩ is 5 kΩ, a third of the whole: 2 V, not 3.
    expect(sharedVolts(10_000, "needle")).toBeCloseTo(2, 3);
    expect(sharedVolts(10_000, "digital")).toBeCloseTo(3, 2);
    expect(shownOf(on("h00c", { probes: ["00", "32"] })).volts).toBe(0);
  });

  test("the two resistors that share the volts change together, and stay that circuit", () => {
    const s = withOhms({ ...STARTS.share, pick: "h22" }, 470);
    expect([s.parts.h02!.ohms, s.parts.h22!.ohms, startOf(s)]).toEqual([470, 470, "share"]);
  });

  test("a named circuit is known however it was reached", () => {
    for (const id of START_IDS) {
      const s = lay(INITIAL, id);
      expect(startOf(s)).toBe(id);
      expect(undo(s).parts).toEqual(INITIAL.parts);
    }
    expect(startOf(remove(INITIAL, "h12"))).toBeUndefined();
  });
});

describe("what happens here", () => {
  const boards = [
    ...START_IDS.map((id) => STARTS[id]),
    // One cell turned round; two rows of cells side by side; a cell charged by the others.
    on("h00c-h10c-h20C-h30c-v00l-v01s-v40l-v41l-h02l-h12b-h22a-h32l", { pick: "h12" }),
    on("h00c-h10c-h20C-h30c-v00l-v01s-v40l-v41l-h02l-h12b-h22a-h32l", { pick: "h20" }),
    on("h00c-h01c-v00l-v10l-v01l-v11l-h02b", { pick: "h02" }),
    on("h00c-h10c-v00r47-v20l-h01l-h11c", { pick: "h11" }),
  ];
  /** Works a sum out as it is printed. */
  const value = (text: string) =>
    Number(
      new Function(`return ${text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`)(),
    );
  test("every sum printed gives the number printed", () => {
    for (const s of boards)
      for (const f of happensOf(s).formulas) {
        const [, left, right] = /^(?:[A-Z] = )?(.+) = ([\d.]+(?: \+ [\d.]+)*) (?:m?A|V|W)$/.exec(
          f.worked,
        )!;
        const [a, b] = [value(left!), value(right!)];
        expect(Math.abs(a - b), f.worked).toBeLessThan(
          0.012 * b + 0.15 * Number(/mA$/.test(f.worked)),
        );
      }
  });

  test("one row of cells is one battery, a turned one against it, and two rows are not", () => {
    expect(battery(INITIAL)).toEqual({ emf: 6, inside: 1 });
    expect(battery(boards[6]!)).toEqual({ emf: 3, inside: 1 });
    expect(battery(boards[8]!)).toBeUndefined();
  });

  test("where the current splits, as much goes out as comes in", () => {
    const join = joinOf(STARTS.parallel)!;
    const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
    expect(sum(join.into)).toBeCloseTo(sum(join.out), 9);
    expect(joinOf(INITIAL)).toBeUndefined();
    // A voltmeter's own trickle is not a branch.
    expect(joinOf(meterOut(INITIAL))).toBeUndefined();
  });
});

describe("the puzzles", () => {
  test("both ammeters read the same, and a wire puts out the lamp it is across", () => {
    const [used, across] = CIRCUIT_PUZZLES;
    if (used?.kind !== "guess" || across?.kind !== "guess") throw new Error("not guesses");
    expect(amps(used.to, "h02")).toBeCloseTo(amps(used.to, "h22"), 9);
    const [before, after] = [shownOf(across.from).each, shownOf(across.to).each];
    expect(after.h12!.light).toBeLessThan(0.001);
    expect(after.h22!.light).toBeGreaterThan(3 * before.h22!.light);
  });

  test("the unmarked resistor shows no value, and what the two meters show gives it", () => {
    const p = CIRCUIT_PUZZLES.find((x) => x.id === "unmarked")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const ohms of p.secrets) {
      const s = meterOut({ ...p.start(ohms), pick: "h12" });
      const piece = piecesOf(s).find((x) => x.gap === "h12")!;
      expect([piece.shows, piece.ohms]).toEqual(["?", undefined]);
      const i = Number(/^(\d+) mA$/.exec(ampsText(amps(s, "h22")))![1]) / 1e3;
      const v = Number(shownOf(s).volts.toFixed(2));
      expect(Math.abs(v / i - ohms), String(ohms)).toBeLessThan(p.within);
    }
  });
});
