import { describe, expect, test } from "bun:test";

import { problems, summary, type Report } from "./whole-run";

const one = (title: string, projectName = "desktop", status?: string, ms = 10) => ({
  title,
  file: "a.spec.ts",
  line: 1,
  tests: [{ projectName, ...(status ? { status, results: [{ duration: ms }] } : {}) }],
});
const report = (...specs: ReturnType<typeof one>[]): Report => ({
  suites: [{ title: "a.spec.ts", suites: [{ title: "group", specs }] }],
});
const listed = report(one("x"), one("x", "phone"), one("y"));

describe("the browser tests, put back together", () => {
  test("a run with every test passed, or skipped by itself, is whole", () => {
    const ran = report(
      one("x", "desktop", "expected"),
      one("x", "phone", "skipped"),
      one("y", "desktop", "expected", 75_000),
    );
    expect(problems(listed, ran)).toEqual([]);
    expect(summary(listed, ran)).toContain("2 passed and 1 skipped themselves, of 3 tests");
    expect(summary(listed, ran)).toContain("| [desktop] a.spec.ts › group › y | 1 min 15 s |");
  });

  test("a test that no machine ran is a problem, on the one project it is missing from", () => {
    const ran = report(one("x", "desktop", "expected"), one("y", "desktop", "expected"));
    expect(problems(listed, ran)).toEqual(["Did not run: [phone] a.spec.ts › group › x"]);
  });

  test("so is one that failed, passed only at a second try, ran twice, or is unknown", () => {
    const x = one("x", "desktop", "expected");
    const phone = one("x", "phone", "expected");
    const y = one("y", "desktop", "expected");
    const of = (...specs: ReturnType<typeof one>[]) => problems(listed, report(...specs));
    expect(of(x, phone, one("y", "desktop", "unexpected"))).toHaveLength(1);
    expect(of(x, phone, one("y", "desktop", "flaky"))).toHaveLength(1);
    expect(of(x, phone, y, y)).toEqual(["Ran more than once: [desktop] a.spec.ts › group › y"]);
    expect(of(x, phone, y, one("z", "desktop", "expected"))).toHaveLength(1);
  });

  test("an empty list, or an error outside any test, never passes", () => {
    expect(problems({ suites: [] }, { suites: [] })).toHaveLength(1);
    const ran = { ...report(one("x", "desktop", "expected")), errors: [{ message: "no server" }] };
    expect(problems(report(one("x")), ran)).toEqual(["Error outside a test: no server"]);
  });
});
