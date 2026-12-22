import { STEPS } from "@pa/engine";
import "@pa/i18n/tours";
import { describe, expect, test } from "bun:test";

import { stepTourFor } from "../src/app/lab/step-tours";

// Each practical's step tours (step-tours.ts): every stop it lists has its words, so none is
// dropped silently, and every step of the reference practical has a tour.
describe.each([
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
])("%s's step tours", (practical) => {
  // The Introduction is its own guide, one part at a time: it has no tour on top.
  test.each(STEPS.filter((s) => s !== "introduction"))(
    "%s has a tour, every stop with a title and a text",
    (step) => {
      const stops = stepTourFor(practical, step);
      expect(stops.length).toBeGreaterThan(0);
      for (const s of stops) {
        expect(s.title.length).toBeGreaterThan(0);
        expect(s.text.length).toBeGreaterThan(20);
        expect(s.target.length).toBeGreaterThan(0);
      }
    },
  );
});

test("a practical without step tours yet has none, so only the screen tour is offered", () => {
  expect(stepTourFor("a-practical-not-built-yet", "measure")).toEqual([]);
});
