import { LOADERS } from "@pa/ui/loaders";
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { SIMULATIONS } from "../src/app/_landing/simulations";
import { CATALOGUE } from "../src/app/experiments/catalogue";

// A loader shows what is opening: every experiment and simulation has its own, new ones too
// (packages/apparatus/scripts/loaders.ts). The pendulum's is drawn by loader-art.ts.
const UI = join(import.meta.dir, "../../../packages/ui/src");
const listed = readFileSync(join(UI, "loaders.css"), "utf8");
const all = [...CATALOGUE, ...SIMULATIONS]
  .map((e) => e.id)
  .filter((id) => id !== "simple-pendulum");

describe("loaders", () => {
  test("every experiment and simulation has a loader of its own", () => {
    expect([...LOADERS].sort()).toEqual([...all].sort());
  });
  for (const id of LOADERS)
    test(`${id}: its pictures are there, it moves, and it is light`, () => {
      expect(listed).toContain(`@import "./loaders/${id}.css";`);
      const rules = readFileSync(join(UI, `loaders/${id}.css`), "utf8");
      const pictures = [...rules.matchAll(/url\("\.\/([^"]+)"\)/g)].map((m) => `loaders/${m[1]}`);
      for (const p of pictures) expect(p.startsWith(`loaders/${id}-`), p).toBe(true);
      expect(pictures.length).toBeGreaterThanOrEqual(2);
      const bytes = pictures.map((p) => {
        expect(existsSync(join(UI, p))).toBe(true);
        return readFileSync(join(UI, p)).length;
      });
      // On screen before the page's own code, also on a slow phone.
      expect(bytes.reduce((a, b) => a + b, 0)).toBeLessThan(130 * 1024);
      expect(rules).toMatch(/animation: pa-loader-(slide|frames)/);
    });
});
