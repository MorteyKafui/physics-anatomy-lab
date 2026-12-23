import { expect, test } from "bun:test";

import { BENCH_VIEWBOX } from "@pa/apparatus";
import { LENS_VIEWBOX } from "@pa/apparatus/converging-lens-figure";
import { MIXTURES_VIEWBOX } from "@pa/apparatus/mixtures-figure";
import { OHMS_LAW_LAB_VIEWBOX } from "@pa/apparatus/ohms-law-figure";

import { BENCH_SHAPES, benchShapeOf } from "../src/app/lab/bench-shapes";
import { VIEW } from "../src/app/lab/build";

const size = ({ width, height }: { width: number; height: number }) => ({ width, height });

test("what stands in for a bench is the shape of the drawing that replaces it", () => {
  expect(size(BENCH_SHAPES.pendulum)).toEqual(size(VIEW));
  expect(size(BENCH_SHAPES.pendulum)).toEqual(size(BENCH_VIEWBOX));
  expect(size(BENCH_SHAPES["ohms-law"])).toEqual(size(OHMS_LAW_LAB_VIEWBOX));
  expect(size(BENCH_SHAPES.lens)).toEqual(size(LENS_VIEWBOX));
  expect(size(BENCH_SHAPES.mixtures)).toEqual(size(MIXTURES_VIEWBOX));
});

test("every experiment has its own bench's shape", () => {
  expect(benchShapeOf("simple-pendulum")).toBe(BENCH_SHAPES.pendulum);
  expect(benchShapeOf("ohms-law")).toBe(BENCH_SHAPES["ohms-law"]);
  expect(benchShapeOf("converging-lens-pins")).toBe(BENCH_SHAPES.lens);
  expect(benchShapeOf("method-of-mixtures-solid")).toBe(BENCH_SHAPES.mixtures);
});
