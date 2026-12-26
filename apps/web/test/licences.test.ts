import { describe, expect, test } from "bun:test";

import { assets, noticesText, packages } from "../scripts/notices";

/**
 * The licences the site may ship (docs/planning/master-plan-gap-fixes.md). GPL and AGPL are not here:
 * they would ask us to give the whole site away on their terms. Read a new licence before adding it.
 */
const ALLOWED = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "OFL-1.1",
  "CC0-1.0",
  "CC-BY-4.0",
  "Zlib",
]);
/** "(MIT AND Zlib)" asks for both; "(MIT OR GPL-3.0)" lets us choose. */
const allowed = (licence: string) =>
  licence
    .replace(/[()]/g, "")
    .split(" OR ")
    .some((choice) => choice.split(" AND ").every((l) => ALLOWED.has(l.trim())));

describe("what the site ships", () => {
  const shipped = [...assets(), ...packages()];

  test("is all under a licence we may use", () => {
    expect(shipped.length).toBeGreaterThan(20);
    expect(
      shipped.filter((n) => !allowed(n.licence)).map((n) => `${n.name}: ${n.licence}`),
    ).toEqual([]);
  });

  test("is all named in the notices, with the licences' own words", () => {
    const text = noticesText(shipped);
    for (const n of shipped) expect(text).toContain(`${n.name}${n.version ? ` ${n.version}` : ""}`);
    // These ask for their copyright line to go with every copy.
    expect(text).toContain("Copyright (c) 2026 Ryan");
    expect(text).toMatch(/Copyright \(c\) .*(Facebook|Meta)/);
  });

  test("a licence we have not read, or a GPL one, is refused", () => {
    for (const no of ["GPL-3.0", "AGPL-3.0-only", "none given", "MIT AND GPL-3.0"])
      expect(allowed(no)).toBe(false);
    for (const yes of ["MIT", "(MIT AND Zlib)", "(MIT OR GPL-3.0)"])
      expect(allowed(yes)).toBe(true);
  });
});
