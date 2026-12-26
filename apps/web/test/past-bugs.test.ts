import { STEPS, type Attempt, type LabEvent, type NewEvent, type Step } from "@pa/engine";
import {
  markLensScript,
  markMixturesScript,
  markOhmsLawScript,
  markPinsScript,
  markScript,
  markSolidScript,
} from "@pa/experiments";
import type { Lesson } from "@pa/experiments/lesson";
import { calorimeterAt } from "@pa/physics";
import { DEFAULT_ENVIRONMENT } from "@pa/instruments";
import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import { lensExamFacts } from "../src/app/lab/converging-lens/exam-facts";
import { pinsExamFacts } from "../src/app/lab/converging-lens-pins/exam-facts";
import { examFacts } from "../src/app/lab/exam/facts";
import { lessonProgress, lessonStep } from "../src/app/lab/lesson-progress";
import { LESSONS } from "../src/app/lab/lessons";
import { mixturesExamFacts } from "../src/app/lab/method-of-mixtures/exam-facts";
import { solidExamFacts } from "../src/app/lab/method-of-mixtures-solid/exam-facts";
import { ohmsLawExamFacts } from "../src/app/lab/ohms-law/exam-facts";
import { reportContent } from "../src/app/lab/report/content";
import { afterFrame } from "../src/app/lab/use-bench-clock";

/**
 * Each bug found in the lab, as the general rule it broke (docs/explanation/past-bugs.md).
 * Every test here was seen to fail with its bug put back.
 */

const attempt = (experimentId: string, mode: Attempt["mode"]): Attempt => ({
  id: "a",
  experimentId,
  mode,
  seed: 7,
  createdAt: 1_760_000_000_000,
  updatedAt: 1_760_000_000_000,
  formatVersion: 1,
  experimentVersion: "1.0.0",
});
const log = (news: readonly NewEvent[]) =>
  news.map((e, i): LabEvent => ({
    ...e,
    id: `${i}`,
    attemptId: "a",
    seq: i + 1,
    device: "d",
    at: 1_760_000_000_000 + i * 1000,
  }));

describe("the bench clock", () => {
  test("never runs back or jumps, whatever times the browser gives its frames", async () => {
    // The first frame after a press can be dated before the press: the clock went a few
    // milliseconds below 0, the heat model refused the time, and the page crashed.
    const frame = fc.double({ min: 0, max: 1e7, noNaN: true });
    await fc.assert(
      fc.property(frame, fc.array(frame, { maxLength: 20 }), (start, frames) => {
        let time = 0;
        let last = start;
        for (const now of frames) {
          const next = afterFrame(time, last, now);
          expect(next).toBeGreaterThanOrEqual(time);
          expect(next - time).toBeLessThanOrEqual(0.1 + 1e-9);
          [time, last] = [next, now];
        }
        const body = { mass: 0.05, specificHeatCapacity: 4200 };
        calorimeterAt(
          {
            hot: { ...body, temperature: 65 },
            cold: [{ ...body, temperature: 28 }],
            room: 28,
            loss: 1e-3,
            mixing: 5,
            lag: 5,
          },
          time,
        );
      }),
    );
  });
});

describe("an exam", () => {
  const MARKERS: Record<string, (a: Attempt, e: readonly LabEvent[]) => { got: number }> = {
    "simple-pendulum": (a, e) => markScript(examFacts(reportContent(a, e, DEFAULT_ENVIRONMENT.g))),
    "ohms-law": (a, e) => markOhmsLawScript(ohmsLawExamFacts(a, e)),
    "converging-lens": (a, e) => markLensScript(lensExamFacts(a, e)),
    "converging-lens-pins": (a, e) => markPinsScript(pinsExamFacts(a, e)),
    "method-of-mixtures": (a, e) => markMixturesScript(mixturesExamFacts(a, e)),
    "method-of-mixtures-solid": (a, e) => markSolidScript(solidExamFacts(a, e)),
  };
  /** Things pressed that are not work: moving about, blank answers, the clock, an empty table. */
  const idle: fc.Arbitrary<NewEvent> = fc.oneof(
    fc.constantFrom(...STEPS).map((step): NewEvent => ({ kind: "step.go-to", data: { step } })),
    fc.boolean().map((playing): NewEvent => ({ kind: "bench.clock", data: { playing } })),
    fc
      .constantFrom("slope", "g", "E", "r", "f", "m1", "m2", "T", "c", "W")
      .map((id): NewEvent => ({ kind: "answer.write", data: { id, value: "", unit: "" } })),
    fc.constantFrom<NewEvent>(
      { kind: "step.complete", data: {} },
      { kind: "table.start", data: { layout: "own", columns: [] } },
      { kind: "coach.hint", data: { hint: "x", rule: "x", skill: "graph" } },
    ),
  );
  for (const [id, mark] of Object.entries(MARKERS))
    test(`${id}: pressing about without doing any work earns no marks`, async () => {
      // A blank script earned marks for a key not left closed and an eye not off the axis.
      await fc.assert(
        fc.property(fc.array(idle, { maxLength: 12 }), (news) => {
          const events = log([
            { kind: "exam.start", data: {} },
            ...news,
            { kind: "exam.hand-in", data: { auto: true } },
          ]);
          expect(mark(attempt(id, "exam"), events).got).toBe(0);
        }),
        { numRuns: 40 },
      );
    });
});

describe("the lesson's goals", () => {
  const FROM_A_TABLE: Step[] = ["tabulate", "plot", "analyse", "conclude"];
  for (const [id, { lesson }] of Object.entries(LESSONS) as [string, { lesson: Lesson }][])
    test(`${id}: none for a table, a graph or a result ticks without a results table`, async () => {
      // Stepping through the lab with nothing tabulated ticked "Plot a graph".
      await fc.assert(
        fc.property(
          fc.array(fc.constantFrom(...STEPS), { maxLength: 12 }),
          fc.subarray([...STEPS]),
          (finished, completed) => {
            const done = lessonProgress(
              lesson,
              attempt(id, "guided"),
              log(finished.map((s) => lessonStep(s))),
              completed,
            );
            lesson.goals.forEach((g, i) => {
              if (!FROM_A_TABLE.includes(g.step)) return;
              expect(["todo", "not-yet"]).toContain(done[i]!.state);
            });
          },
        ),
      );
    });
});
