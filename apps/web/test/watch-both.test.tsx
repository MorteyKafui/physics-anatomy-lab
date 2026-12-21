import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Json } from "@pa/engine";
import { hasMessage, type MessageKey } from "@pa/i18n";
import "@pa/i18n/converging-lens-pages";
import "@pa/i18n/method-of-mixtures-pages";
import "@pa/i18n/ohms-law-pages";
import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { WatchFor } from "../src/app/lab/practical-review/watch";
import { watchLens, watchPins } from "../src/app/lab/practical-review/watch-lens";
import { watchSolid, watchWater } from "../src/app/lab/practical-review/watch-mixtures";
import { watchOhmsLaw } from "../src/app/lab/practical-review/watch-ohms-law";

// Watch both in every practical's Review (FixExperiment board): for each mistake the bench can
// show, the student's way and the right way are two different Anatomy pictures, each with a
// caption that has its numbers filled in, and each mistake is one the practical's checks make.

const rulesSource = readdirSync(join(import.meta.dir, "../../../packages/experiments/src"))
  .filter((f) => f.endsWith(".ts"))
  .map((f) => readFileSync(join(import.meta.dir, "../../../packages/experiments/src", f), "utf8"))
  .join("\n");

const reading = (data: Record<string, Json>) => ({ id: "r1", data });
const LENS = reading({
  u: 30,
  v: 30,
  blur: 0.002,
  sharpestAt: 0.3,
  s: 0.32,
  viewAngleDeg: 0,
  offAxis: 0.004,
  readFrom: "centre",
});
const PINS = reading({
  x: 30,
  y: 30,
  s: 0.33,
  at: 0.3,
  atOnAxis: 0.3,
  left: 0.01,
  eye: 0,
  tipGap: 0,
  readFrom: "centre",
});
const WATER = reading({
  volume: 50,
  start: 28,
  highest: 43.5,
  t: 20,
  cold: 50,
  hot: 50,
  covered: true,
  stirring: true,
  pouredAfter: 0,
  coldAngle: 0,
  hotAngle: 0,
  thermometerAngle: 0,
});
const SOLID = reading({
  solid: 100,
  empty: 120,
  filled: 170,
  start: 28,
  highest: 40.1,
  t: 30,
  last: 30,
  c: 400,
  water: 50,
  after: 0,
  covered: true,
  stirring: true,
  shaken: true,
  gently: true,
  thermometerAngle: 0,
});

const CASES: [string, WatchFor, ReturnType<typeof reading>, string, Record<string, number>][] = [
  ["lens", watchLens, LENS, "lens-read-from-edge", { count: 2, cm: 1 }],
  ["lens", watchLens, LENS, "lens-not-coaxial", { mm: 4 }],
  ["lens", watchLens, LENS, "lens-blurred-image", { count: 1, cm: 2 }],
  ["pins", watchPins, PINS, "pins-read-from-edge", { count: 1, cm: 1 }],
  ["pins", watchPins, PINS, "pins-parallax-left", { cm: 3 }],
  [
    "Ohm's law",
    watchOhmsLaw,
    reading({}),
    "ohms-law-key-left-closed",
    { seconds: 40, millivolts: 12 },
  ],
  [
    "water",
    watchWater,
    WATER,
    "mixtures-read-before-peak",
    { count: 1, seconds: 20, peakSeconds: 45, celsius: 1.4 },
  ],
  ["water", watchWater, WATER, "mixtures-not-covered", { count: 1, celsius: 0.8 }],
  [
    "solid",
    watchSolid,
    SOLID,
    "solid-read-before-peak",
    { count: 1, seconds: 30, peakSeconds: 60, celsius: 1.2 },
  ],
  ["solid", watchSolid, SOLID, "solid-not-covered", { count: 1, percent: 4 }],
  ["solid", watchSolid, SOLID, "solid-water-carried", { grams: 0.5 }],
  ["solid", watchSolid, SOLID, "solid-splashed", { grams: 2 }],
];

describe("Watch both in every practical's Review", () => {
  test.each(CASES)("%s: %p", (_, watch, r, rule, params) => {
    expect(rulesSource).toContain(`"${rule}"`);
    const pair = watch({ rule, params }, [r]);
    expect(pair).toBeDefined();
    if (!pair) return;
    const yours = renderToStaticMarkup(<>{pair.yours.figure}</>);
    const right = renderToStaticMarkup(<>{pair.right.figure}</>);
    expect(yours).toContain("<svg");
    expect(right).toContain("<svg");
    expect(yours).not.toBe(right);
    for (const caption of [pair.yours.caption, pair.right.caption]) {
      expect(caption).not.toContain("{");
      expect(caption).not.toContain("experiments.");
      expect(caption).not.toContain("NaN");
    }
  });

  test("a mistake the bench cannot show gets no pictures", () => {
    expect(watchLens({ rule: "lens-scale-at-angle", params: {} }, [LENS])).toBeUndefined();
    expect(watchOhmsLaw({ rule: "ohms-law-jockey-slid", params: {} }, [])).toBeUndefined();
    expect(watchWater({ rule: "mixtures-not-stirred", params: {} }, [WATER])).toBeUndefined();
  });

  test("the shared labels are in the messages", () => {
    for (const k of ["review.any.watchYours", "review.any.watchRight", "review.any.watchFigure"])
      expect(hasMessage(k as MessageKey)).toBe(true);
  });
});
