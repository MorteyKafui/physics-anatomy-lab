import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { LENS_PARTS } from "@pa/apparatus/converging-lens-figure";
import { MIXTURES_PARTS } from "@pa/apparatus/mixtures-figure";
import { OHMS_LAW_PARTS } from "@pa/apparatus/ohms-law-figure";
import { STEPS } from "@pa/engine";
import { PENDULUM_PARTS } from "@pa/experiments";
import type { StepFrames } from "@pa/experiments/step-frames";
import { LENS_FRAMES } from "@pa/experiments/step-frames-lens";
import { OHMS_LAW_FRAMES } from "@pa/experiments/step-frames-ohms-law";
import { PENDULUM_FRAMES } from "@pa/experiments/step-frames-pendulum";
import { PINS_FRAMES } from "@pa/experiments/step-frames-pins";
import { SOLID_FRAMES } from "@pa/experiments/step-frames-solid";
import { WATER_FRAMES } from "@pa/experiments/step-frames-water";
import { hasMessage } from "@pa/i18n";
import "@pa/i18n/camera";
import { describe, expect, test } from "bun:test";

// The step camera (StepCamera board): every practical in the lab names, for every step, the parts
// of its bench the view frames, and its lab passes them to the bench. A practical added to the
// lab without frames fails here.
const LAB = join(import.meta.dir, "../src/app/lab");

/** Every practical the lab has: the pendulum's own screen, and each folder with a page and a screen. */
const inLab = [
  "simple-pendulum",
  ...readdirSync(LAB, { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        ["page.tsx", "screen.tsx"].every((f) => readdirSync(join(LAB, d.name)).includes(f)),
    )
    .map((d) => d.name),
];

const FRAMES: Record<
  string,
  { frames: StepFrames; module: string; screen: string; parts: readonly string[] }
> = {
  "simple-pendulum": {
    frames: PENDULUM_FRAMES,
    module: "step-frames-pendulum",
    screen: "lab-screen.tsx",
    parts: [...PENDULUM_PARTS, "rule"],
  },
  "ohms-law": {
    frames: OHMS_LAW_FRAMES,
    module: "step-frames-ohms-law",
    screen: "ohms-law/screen.tsx",
    parts: OHMS_LAW_PARTS,
  },
  "converging-lens": {
    frames: LENS_FRAMES,
    module: "step-frames-lens",
    screen: "converging-lens/screen.tsx",
    parts: LENS_PARTS,
  },
  "converging-lens-pins": {
    frames: PINS_FRAMES,
    module: "step-frames-pins",
    screen: "converging-lens-pins/screen.tsx",
    parts: LENS_PARTS,
  },
  "method-of-mixtures": {
    frames: WATER_FRAMES,
    module: "step-frames-water",
    screen: "method-of-mixtures/screen.tsx",
    parts: MIXTURES_PARTS,
  },
  "method-of-mixtures-solid": {
    frames: SOLID_FRAMES,
    module: "step-frames-solid",
    screen: "method-of-mixtures-solid/screen.tsx",
    parts: MIXTURES_PARTS,
  },
};

test("the lab has the six practicals", () => {
  expect(inLab.length).toBe(6);
});

describe.each(inLab)("%s's step frames", (practical) => {
  test("it has frames, and its lab passes them to the bench", () => {
    const f = FRAMES[practical];
    expect(f, `${practical} has no step frames`).toBeDefined();
    const screen = readFileSync(join(LAB, f!.screen), "utf8");
    expect(screen).toContain(`@pa/experiments/${f!.module}"`);
    expect(screen).toMatch(/camera=\{\{[^}]*step: state\.step/);
  });

  test.each([...STEPS])("%s has a frame of the bench's own parts, said in words", (step) => {
    const f = FRAMES[practical]!;
    const frame = f.frames[step];
    expect(Array.isArray(frame)).toBe(true);
    for (const part of frame) expect(f.parts).toContain(part);
    if (frame.length) expect(hasMessage(`lab.camera.frame.${practical}.${step}`)).toBe(true);
  });

  test("Measure opens framed on the parts it is read from", () => {
    expect(FRAMES[practical]!.frames.measure.length).toBeGreaterThan(0);
  });
});
