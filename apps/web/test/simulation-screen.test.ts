import { describe, expect, test } from "bun:test";

import {
  decodeState,
  encodeState,
  foundNow,
  niceTicks,
  nudge,
  readTyped,
  remember,
  shown,
  snap,
  type NumberSpec,
  type Prompt,
} from "../src/app/simulations/_screen/logic";

const load: NumberSpec = { min: 0.5, max: 5, step: 0.1, decimals: 2, fine: 0.1, coarse: 1 };

describe("a number control", () => {
  test("snaps to its step and stays in range, clean of float noise", () => {
    expect(snap(2.54, load)).toBe(2.5);
    expect(snap(2.56, load)).toBe(2.6);
    expect(snap(0.1 + 0.2, load)).toBe(0.5);
    expect(snap(99, load)).toBe(5);
    expect(snap(Number.NaN, load)).toBe(0.5);
  });

  test("the ± buttons move by 0.1 and by 1, then snap", () => {
    expect(nudge(2.5, 0.1, load)).toBe(2.6);
    expect(nudge(2.5, -1, load)).toBe(1.5);
    expect(nudge(4.5, 1, load)).toBe(5);
    expect(nudge(0.7, -1, load)).toBe(0.5);
    let v = 0.5;
    for (let i = 0; i < 45; i++) v = nudge(v, 0.1, load);
    expect(v).toBe(5);
  });

  test("reads a typed value, with a comma or a point, and refuses words", () => {
    expect(readTyped("2.53", load)).toBe(2.5);
    expect(readTyped(" 3,7 ", load)).toBe(3.7);
    expect(readTyped("12", load)).toBe(5);
    expect(readTyped(".8", load)).toBe(0.8);
    expect(readTyped("two", load)).toBeUndefined();
    expect(readTyped("", load)).toBeUndefined();
    expect(readTyped("1e3", load)).toBeUndefined();
  });

  test("shows its value with its own decimals", () => {
    expect(shown(2.5, load)).toBe("2.50");
  });
});

describe("the share link", () => {
  test("round-trips a state", () => {
    const query = encodeState({ load: "2.5", length: "39.0", wire: "steel-30", fork: "256" });
    const back = decodeState(query, {
      load: (raw) => String(snap(Number(raw), load)),
      length: (raw) => raw,
      wire: (raw) => raw,
      fork: (raw) => raw,
    });
    expect(back).toEqual({ load: "2.5", length: "39.0", wire: "steel-30", fork: "256" });
  });

  test("reads only what the simulation knows, through its own checks", () => {
    const back = decodeState("load=99&evil=1&wire=lead", {
      load: (raw) => String(snap(Number(raw), load)),
      wire: (raw) => (raw === "steel-30" ? raw : undefined),
    });
    expect(back).toEqual({ load: "5" });
  });
});

describe("the Try this prompts", () => {
  interface S {
    load: number;
    note: number;
  }
  const quadruple: Prompt<S> = {
    id: "four",
    found: (now, before) => before.some((b) => Math.abs(now.load / b.load - 4) < 0.02),
  };
  const high: Prompt<S> = { id: "high", found: (now) => now.note > 500 };

  test("each checks itself against the states before it", () => {
    const history: S[] = [{ load: 1, note: 200 }];
    const none = new Set<string>();
    expect(foundNow([quadruple, high], { load: 2, note: 280 }, history, none)).toBeUndefined();
    expect(foundNow([quadruple, high], { load: 4, note: 400 }, history, none)?.id).toBe("four");
  });

  test("they are offered one at a time, in order", () => {
    const loud = { load: 2, note: 600 };
    expect(foundNow([quadruple, high], loud, [], new Set())).toBeUndefined();
    expect(foundNow([quadruple, high], loud, [], new Set(["four"]))?.id).toBe("high");
    expect(foundNow([quadruple, high], loud, [], new Set(["four", "high"]))).toBeUndefined();
  });

  test("a prompt can ask for a tool to be out", () => {
    const ruler: Prompt<S> = { id: "gap", found: (_, __, layers) => Boolean(layers.ruler) };
    const s = { load: 1, note: 0 };
    expect(foundNow([ruler], s, [], new Set(), { ruler: false })).toBeUndefined();
    expect(foundNow([ruler], s, [], new Set(), { ruler: true })?.id).toBe("gap");
  });

  test("the history keeps the states visited, without repeats, up to a limit", () => {
    const same = (a: S, b: S) => a.load === b.load;
    let h: readonly S[] = [];
    h = remember(h, { load: 1, note: 0 }, same);
    h = remember(h, { load: 1, note: 0 }, same);
    h = remember(h, { load: 2, note: 0 }, same);
    expect(h.map((s) => s.load)).toEqual([1, 2]);
    for (let i = 0; i < 50; i++) h = remember(h, { load: i + 3, note: 0 }, same, 10);
    expect(h).toHaveLength(10);
  });
});

describe("graph ticks", () => {
  test("nice steps from zero past the top", () => {
    expect(niceTicks(10)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(1600, 4)).toEqual([0, 500, 1000, 1500]);
    expect(niceTicks(0)).toEqual([0]);
  });

  test("and between two ends that are not zero", () => {
    expect(niceTicks(70, 5, 10)).toEqual([20, 40, 60]);
    expect(niceTicks(300, 5, 95)).toEqual([100, 150, 200, 250, 300]);
  });
});
