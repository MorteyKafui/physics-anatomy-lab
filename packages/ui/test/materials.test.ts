import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LINE_MATERIALS, MATERIALS } from "../src/materials";

const css = readFileSync(join(import.meta.dir, "../src/materials.css"), "utf8");
const inCss: string[] = [...css.matchAll(/\[data-material="([a-z-]+)"\]/g)].map((m) => m[1]!);

describe("materials.css and materials.ts list the same materials", () => {
  test.each([...MATERIALS])("%s has its tones", (name) => {
    expect(inCss).toContain(name);
  });
  test("no material in the CSS is missing from the list", () => {
    const names: readonly string[] = MATERIALS;
    for (const name of inCss) expect(names.includes(name)).toBe(true);
  });
  test("every solid material sets all four side tones, the top and its edges", () => {
    for (const name of MATERIALS.filter((m) => !LINE_MATERIALS.includes(m))) {
      const start = css.indexOf(`[data-material="${name}"]`);
      const block = css.slice(start, css.indexOf("}", start));
      for (const v of ["shade-0", "shade-1", "shade-2", "shade-3", "top", "lo", "paper"])
        expect(block).toContain(`--anatomy-${v}:`);
    }
  });
});
