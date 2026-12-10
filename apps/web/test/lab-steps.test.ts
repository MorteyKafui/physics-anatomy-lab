import { describe, expect, test } from "bun:test";

import { decide, guidedProjection, initialGuidedState, STEPS, type GuidedState } from "@pa/engine";

import {
  isHidden,
  pastHidden,
  percentDone,
  shownNeighbour,
  shownSteps,
  stepPlace,
} from "../src/app/lab/lab-steps";

const PRACTICALS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
];

// Every practical's lab now builds all ten steps (LabOpen board); the pendulum gained Question,
// Predict and Check last.
describe("the steps each practical's lab shows", () => {
  test("every practical shows all ten", () => {
    for (const id of PRACTICALS) expect(shownSteps(id), id).toEqual([...STEPS]);
  });

  test("Measure, where readings are taken, and Report are never left out", () => {
    for (const id of PRACTICALS) {
      expect(isHidden(id, "measure"), id).toBe(false);
      expect(isHidden(id, "report"), id).toBe(false);
    }
  });

  test("steps are numbered among the ones shown", () => {
    expect(stepPlace("simple-pendulum", "build")).toEqual({ n: 3, total: 10 });
    expect(stepPlace("simple-pendulum", "measure")).toEqual({ n: 5, total: 10 });
    expect(stepPlace("ohms-law", "measure")).toEqual({ n: 5, total: 10 });
  });

  test("progress counts the steps done", () => {
    expect(percentDone("simple-pendulum", ["question", "predict"])).toBe(20);
    expect(percentDone("simple-pendulum", ["question", "predict", "build", "check"])).toBe(40);
  });

  test("the next and previous steps are the neighbours", () => {
    expect(shownNeighbour("simple-pendulum", "build", 1)).toBe("check");
    expect(shownNeighbour("simple-pendulum", "measure", -1)).toBe("check");
    expect(shownNeighbour("simple-pendulum", "question", -1)).toBeUndefined();
  });
});

/** Run the step machine on pastHidden's commands, as use-attempt.ts does with the event store. */
function carried(id: string, state: GuidedState): GuidedState {
  let s = state;
  for (let guard = 0; guard < 2 * STEPS.length; guard++) {
    const command = pastHidden(id, s);
    if (!command) break;
    const d = decide(s, command);
    if (!d.ok) break;
    s = d.events.reduce(
      (x, e) =>
        guidedProjection.apply(x, { ...e, id: "", attemptId: "", seq: 0, device: "", at: 0 }),
      s,
    );
  }
  return s;
}

describe("carrying an attempt past the steps its lab leaves out", () => {
  test("with nothing left out, a new attempt stays on Question", () => {
    for (const id of PRACTICALS) {
      const fresh = carried(id, initialGuidedState({ mode: "guided" }));
      expect(fresh.step, id).toBe("question");
      expect(fresh.completed, id).toEqual([]);
    }
  });
});
