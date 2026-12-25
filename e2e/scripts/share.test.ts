import { describe, expect, test } from "bun:test";

import { learn, line, shares, type Timings } from "./share";
import type { Report } from "./whole-run";

const timings: Timings = {
  files: { "[desktop] a.spec.ts": 1, "[phone] a.spec.ts": 2 },
  slow: { "[phone] a.spec.ts › long": 9 },
};
const many = Array.from({ length: 9 }, (_, i) => `[desktop] a.spec.ts › t${i}`);

describe("the browser tests, shared between machines by time", () => {
  test("every test is in one part, and in one only", () => {
    const names = [...many, "[phone] a.spec.ts › long", "[phone] new.spec.ts › not timed yet"];
    for (const parts of [1, 2, 3, 20])
      expect(shares(names, timings, parts).flat().sort()).toEqual([...names].sort());
  });

  test("a slow test counts for the time it takes", () => {
    const [first, second] = shares([...many, "[phone] a.spec.ts › long"], timings, 2);
    expect(first).toEqual(["[phone] a.spec.ts › long"]);
    expect(second).toEqual(many);
  });

  test("the order the tests are listed in changes nothing, so machines agree", () => {
    expect(shares([...many].reverse(), timings, 4)).toEqual(shares(many, timings, 4));
  });

  test("timings are learnt by file, and by test when it is slow; budgets are left out", () => {
    const spec = (title: string, projectName: string, duration: number) => ({
      title,
      file: "a.spec.ts",
      line: 1,
      tests: [{ projectName, status: "expected", results: [{ duration }] }],
    });
    const ran: Report = {
      suites: [
        {
          title: "a.spec.ts",
          specs: [
            spec("x", "phone", 1000),
            spec("y", "phone", 3000),
            spec("long", "phone", 9000),
            spec("budget", "performance", 5000),
          ],
        },
      ],
    };
    expect(learn(ran)).toEqual({
      files: { "[phone] a.spec.ts": 2 },
      slow: { "[phone] a.spec.ts › long": 9 },
    });
  });

  test("a line is what --test-list reads", () => {
    expect(line("[phone] a.spec.ts › group › x")).toBe("[phone] › a.spec.ts › group › x");
  });
});
