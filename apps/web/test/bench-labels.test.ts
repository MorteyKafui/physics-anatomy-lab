import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { LENS_PARTS } from "@pa/apparatus/converging-lens-figure";
import { MIXTURES_PARTS } from "@pa/apparatus/mixtures-figure";
import { OHMS_LAW_PARTS } from "@pa/apparatus/ohms-law-figure";
import { STEPS } from "@pa/engine";
import { PENDULUM_PARTS } from "@pa/experiments";
import type { BenchLabels } from "@pa/experiments/bench-labels";
import { LENS_LABELS } from "@pa/experiments/bench-labels-lens";
import { OHMS_LAW_LABELS } from "@pa/experiments/bench-labels-ohms-law";
import { PENDULUM_LABELS } from "@pa/experiments/bench-labels-pendulum";
import { PINS_LABELS } from "@pa/experiments/bench-labels-pins";
import { SOLID_LABELS } from "@pa/experiments/bench-labels-solid";
import { WATER_LABELS } from "@pa/experiments/bench-labels-water";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/bench-labels";
import { describe, expect, test } from "bun:test";

// Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): every practical
// in the lab declares them in its own module, and its lab passes them to the shared frame. A
// practical added to the lab without them fails here.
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

const LABELS: Record<
  string,
  { labels: BenchLabels; module: string; screen: string; parts: readonly string[] }
> = {
  "simple-pendulum": {
    labels: PENDULUM_LABELS,
    module: "bench-labels-pendulum",
    screen: "lab-screen.tsx",
    parts: [...PENDULUM_PARTS, "rule"],
  },
  "ohms-law": {
    labels: OHMS_LAW_LABELS,
    module: "bench-labels-ohms-law",
    screen: "ohms-law/screen.tsx",
    parts: OHMS_LAW_PARTS,
  },
  "converging-lens": {
    labels: LENS_LABELS,
    module: "bench-labels-lens",
    screen: "converging-lens/screen.tsx",
    parts: LENS_PARTS,
  },
  "converging-lens-pins": {
    labels: PINS_LABELS,
    module: "bench-labels-pins",
    screen: "converging-lens-pins/screen.tsx",
    parts: LENS_PARTS,
  },
  "method-of-mixtures": {
    labels: WATER_LABELS,
    module: "bench-labels-water",
    screen: "method-of-mixtures/screen.tsx",
    parts: MIXTURES_PARTS,
  },
  "method-of-mixtures-solid": {
    labels: SOLID_LABELS,
    module: "bench-labels-solid",
    screen: "method-of-mixtures-solid/screen.tsx",
    parts: MIXTURES_PARTS,
  },
};

describe.each(inLab)("%s's bench labels", (practical) => {
  test("it has them, and its lab loads them into the frame", () => {
    const f = LABELS[practical];
    expect(f, `${practical} has no bench labels`).toBeDefined();
    expect(f!.labels.experiment).toBe(practical);
    const screen = readFileSync(join(LAB, f!.screen), "utf8");
    expect(screen).toContain(`import("@pa/experiments/${f!.module}")`);
    expect(screen).toMatch(/benchLabels=\{loadBenchLabels\}/);
  });

  test("Measure has at least one label, each pinned to a part its figure draws, in words", () => {
    const { labels, parts } = LABELS[practical]!;
    const measure = labels.labels.measure ?? [];
    expect(measure.length).toBeGreaterThan(0);
    for (const step of STEPS)
      for (const l of labels.labels[step] ?? []) {
        expect(parts).toContain(l.part);
        for (const k of ["title", "good", "goodValue", "bad", "badValue", "why"]) {
          const key = `lab.labels.${practical}.${l.id}.${k}`;
          expect(hasMessage(key), key).toBe(true);
          // Every placeholder is filled by the label's own numbers.
          const said = t(key as MessageKey, k.startsWith("good") ? l.good : l.bad);
          expect(said, key).not.toMatch(/\{\w+\}/);
        }
        // The right way and the wrong way give different numbers.
        expect(l.good).not.toEqual(l.bad);
      }
  });

  test("Tricky steps have reasons, and every step has a time", () => {
    const { labels } = LABELS[practical]!;
    expect(labels.tricky.length).toBeGreaterThan(0);
    for (const step of labels.tricky)
      expect(hasMessage(`lab.tricky.${practical}.${step}`)).toBe(true);
    for (const step of STEPS) expect(labels.minutes[step]).toBeGreaterThan(0);
  });
});
