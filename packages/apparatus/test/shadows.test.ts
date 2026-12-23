import { describe, expect, test } from "bun:test";
import { LENS_ART } from "../src/converging-lens-art";
import { MIXTURES_ART } from "../src/mixtures-art";
import { OHMS_LAW_ART } from "../src/ohms-law-art";
import { PENDULUM_ART } from "../src/pendulum-art";
import { shadowsOf } from "../src/shadows";

const BENCHES = {
  pendulum: PENDULUM_ART.items,
  "Ohm's law": OHMS_LAW_ART.items,
  "converging lens": LENS_ART.items,
  "method of mixtures": MIXTURES_ART.items,
};
const named = (svg: string) => [...svg.matchAll(/data-shadow="([^"]+)"/g)].map((m) => m[1]!);

describe("the shadows on a bench", () => {
  for (const [name, items] of Object.entries(BENCHES)) {
    const bench = items.filter((i) => i.part === "bench");
    const svg = bench.map((i) => i.svg).join("");
    test(`${name}: every shadow belongs to a part of the drawing`, () => {
      const parts = new Set<string>([...items.map((i) => i.part), "wire"]);
      expect(named(svg).length).toBeGreaterThan(0);
      for (const part of named(svg)) expect(parts).toContain(part);
    });
    test(`${name}: an empty bench has no shadows, and keeps its wood`, () => {
      const empty = shadowsOf(svg, () => false);
      expect(named(empty)).toEqual([]);
      expect(empty).not.toContain("pa-cast");
      expect(empty).toContain("pa-grain");
    });
  }

  test("a part that is there keeps its shadow; lifted, it no longer touches the bench", () => {
    const svg = MIXTURES_ART.items[0]!.svg;
    const one = shadowsOf(svg, (p) => p === "balance");
    expect(new Set(named(one))).toEqual(new Set(["balance"]));
    expect(one).toContain("pa-touch");
    const lifted = shadowsOf(svg, () => true, true);
    expect(lifted).toContain("pa-cast");
    expect(lifted).not.toContain("pa-touch");
  });

  test("a part's box is the part's own size, not its shadow's or its grain's", () => {
    for (const art of [PENDULUM_ART, OHMS_LAW_ART, LENS_ART, MIXTURES_ART]) {
      for (const box of Object.values(art.boxes)) {
        const [left, top, right, bottom] = box as readonly number[];
        expect(left!).toBeGreaterThanOrEqual(0);
        expect(top!).toBeGreaterThanOrEqual(0);
        expect(right!).toBeLessThanOrEqual(art.width);
        expect(bottom!).toBeLessThanOrEqual(art.height);
      }
    }
  });
});
