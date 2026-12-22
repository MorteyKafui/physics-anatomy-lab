import { describe, expect, test } from "bun:test";

import { decide, guidedProjection, initialGuidedState, STEPS, type GuidedState } from "@pa/engine";

import {
  isHidden,
  pastHidden,
  percentDone,
  shownNeighbour,
  shownSteps,
  stepFromLink,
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

// Every experiment's lab builds all eight steps (ADR 0057).
describe("the steps each practical's lab shows", () => {
  test("every experiment shows all eight", () => {
    for (const id of PRACTICALS) expect(shownSteps(id), id).toEqual([...STEPS]);
  });

  test("Measure, where readings are taken, and Report are never left out", () => {
    for (const id of PRACTICALS) {
      expect(isHidden(id, "measure"), id).toBe(false);
      expect(isHidden(id, "report"), id).toBe(false);
    }
  });

  test("steps are numbered among the ones shown", () => {
    expect(stepPlace("simple-pendulum", "build")).toEqual({ n: 2, total: 8 });
    expect(stepPlace("simple-pendulum", "measure")).toEqual({ n: 3, total: 8 });
    expect(stepPlace("ohms-law", "measure")).toEqual({ n: 3, total: 8 });
  });

  test("progress counts the steps done", () => {
    expect(percentDone("simple-pendulum", ["introduction"])).toBe(13);
    expect(percentDone("simple-pendulum", ["introduction", "build"])).toBe(25);
  });

  test("the next and previous steps are the neighbours", () => {
    expect(shownNeighbour("simple-pendulum", "build", 1)).toBe("measure");
    expect(shownNeighbour("simple-pendulum", "measure", -1)).toBe("build");
    expect(shownNeighbour("simple-pendulum", "introduction", -1)).toBeUndefined();
  });
});

describe("a link that asks for a step", () => {
  test("goes to it, and an older link's step is the one it is part of now", () => {
    const to = (step: string) => stepFromLink("simple-pendulum", `?step=${step}`);
    expect(to("measure")).toBe("measure");
    expect(to("question")).toBe("introduction");
    expect(to("predict")).toBe("introduction");
    expect(to("check")).toBe("build");
    expect(to("nowhere")).toBeUndefined();
    expect(stepFromLink("simple-pendulum", "")).toBeUndefined();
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
  test("with nothing left out, a new attempt stays on Introduction", () => {
    for (const id of PRACTICALS) {
      const fresh = carried(id, initialGuidedState({ mode: "guided" }));
      expect(fresh.step, id).toBe("introduction");
      expect(fresh.completed, id).toEqual([]);
    }
  });
});
