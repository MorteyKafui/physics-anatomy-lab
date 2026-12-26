import { describe, expect, test } from "bun:test";

import { csvText } from "../src/app/lab/snapshot-export";

const row = (...cells: string[]) => csvText(["a"], [cells]).split("\r\n")[1];

describe("a table saved as CSV", () => {
  test("never runs as a formula in the spreadsheet of whoever opens it", () => {
    expect(row('=HYPERLINK("http://x","y")')).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
    for (const start of ["=1+1", "+cmd", "-2+3", "@SUM(A1)", "\t=1"])
      expect(row(start)).toBe(`'${start}`);
  });

  test("keeps readings and words as they are", () => {
    expect(row("-0.25", "+1.5", "3.733", "", "late start")).toBe("-0.25,+1.5,3.733,,late start");
    expect(row("a, b", 'say "g"')).toBe('"a, b","say ""g"""');
  });
});
