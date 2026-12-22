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

// Every experiment's lab builds all eight steps (ADR 0057).
describe("the steps a run shows", () => {
  test("practice shows all eight", () => {
    expect(shownSteps()).toEqual([...STEPS]);
    expect(shownSteps("guided")).toEqual([...STEPS]);
  });

  test("Measure, where readings are taken, and Report are never left out", () => {
    for (const mode of [undefined, "guided", "exam", "what-if"]) {
      expect(isHidden("measure", mode), mode).toBe(false);
      expect(isHidden("report", mode), mode).toBe(false);
    }
  });

  test("an exam opens on Build, says nothing in notes, and ends at part (b)", () => {
    expect(shownSteps("exam")).toEqual([
      "build",
      "measure",
      "tabulate",
      "plot",
      "analyse",
      "report",
    ]);
    expect(stepPlace("report", "exam")).toEqual({ n: 6, total: 6 });
    expect(shownNeighbour("analyse", 1, "exam")).toBe("report");
    expect(shownNeighbour("build", -1, "exam")).toBeUndefined();
  });

  test("steps are numbered among the ones shown", () => {
    expect(stepPlace("build")).toEqual({ n: 2, total: 8 });
    expect(stepPlace("measure")).toEqual({ n: 3, total: 8 });
    expect(stepPlace("measure")).toEqual({ n: 3, total: 8 });
  });

  test("progress counts the steps done", () => {
    expect(percentDone(["introduction"])).toBe(13);
    expect(percentDone(["introduction", "build"])).toBe(25);
  });

  test("the next and previous steps are the neighbours", () => {
    expect(shownNeighbour("build", 1)).toBe("measure");
    expect(shownNeighbour("measure", -1)).toBe("build");
    expect(shownNeighbour("introduction", -1)).toBeUndefined();
  });
});

describe("a link that asks for a step", () => {
  test("goes to it, and an older link's step is the one it is part of now", () => {
    const to = (step: string) => stepFromLink(`?step=${step}`);
    expect(to("measure")).toBe("measure");
    expect(to("question")).toBe("introduction");
    expect(to("predict")).toBe("introduction");
    expect(to("check")).toBe("build");
    expect(to("nowhere")).toBeUndefined();
    expect(stepFromLink("")).toBeUndefined();
  });
});

/** Run the step machine on pastHidden's commands, as use-attempt.ts does with the event store. */
function carried(state: GuidedState): GuidedState {
  let s = state;
  for (let guard = 0; guard < 2 * STEPS.length; guard++) {
    const command = pastHidden(s);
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
  test("practice leaves nothing out: a new attempt stays on Introduction", () => {
    const fresh = carried(initialGuidedState({ mode: "guided" }));
    expect(fresh.step).toBe("introduction");
    expect(fresh.completed).toEqual([]);
  });

  test("an exam opens on Build", () => {
    const fresh = carried(initialGuidedState({ mode: "exam" }));
    expect(fresh.step).toBe("build");
    expect(fresh.completed).toEqual(["introduction"]);
  });
});
