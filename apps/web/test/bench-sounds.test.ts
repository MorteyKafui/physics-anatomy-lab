import { describe, expect, test } from "bun:test";

import { LAB_SOUNDS, SOUND_RECIPES } from "@pa/audio";
import { PENDULUM_PARTS } from "@pa/experiments";

import { CATALOGUE } from "../src/app/experiments/catalogue";
import { BENCH_SOUNDS, benchSound, PART_SOUNDS } from "../src/app/lab/bench-sounds";

describe("the sounds of the bench", () => {
  test("every experiment has its own", () => {
    const voiced = new Set<string>([...Object.keys(BENCH_SOUNDS), "simple-pendulum"]);
    for (const { id } of CATALOGUE) expect(voiced).toContain(id);
    expect(Object.keys(PART_SOUNDS).sort()).toEqual([...PENDULUM_PARTS].sort());
  });

  test("each is a sound the lab can play, or a decision that there is none", () => {
    const named = Object.values(BENCH_SOUNDS).flatMap((b) => Object.values(b));
    for (const sound of [...named, ...Object.values(PART_SOUNDS)])
      if (sound !== null) expect(SOUND_RECIPES[sound].length).toBeGreaterThan(0);
  });

  test("no sound was made and then left unused", () => {
    // The stopwatch, the count's beat and the bob's swish are played by the pendulum's own clock.
    const used = new Set<string | null>([
      "stopwatch",
      "beat",
      "swish",
      ...Object.values(PART_SOUNDS),
      ...Object.values(BENCH_SOUNDS).flatMap((b) => Object.values(b)),
    ]);
    expect(LAB_SOUNDS.filter((s) => !used.has(s))).toEqual([]);
  });

  test("the jockey taps, water pours, and moving your eye is silent", () => {
    expect(benchSound("ohms-law", { type: "press-jockey" })).toBe("jockey");
    expect(benchSound("method-of-mixtures", { type: "pour" })).toBe("pour");
    expect(benchSound("converging-lens-pins", { type: "set-eye" })).toBeUndefined();
  });
});
