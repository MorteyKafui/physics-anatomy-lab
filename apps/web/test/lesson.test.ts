import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Attempt, LabEvent, NewEvent, Step } from "@pa/engine";
import { PENDULUM_LESSON } from "@pa/experiments/lesson-pendulum";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lesson";
import { describe, expect, test } from "bun:test";

import { CATALOGUE } from "../src/app/experiments/catalogue";
import { shownSteps } from "../src/app/lab/lab-steps";
import { aboutLabsDrawing, lessonProgress, lessonStep } from "../src/app/lab/lesson-progress";
import { LESSONS } from "../src/app/lab/lessons";

// The lesson details (LessonDetails board): every practical in the lab declares its goals, its
// difficulty and its time. A practical added to the lab without them fails here.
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

test("the lab, the catalogue and the lessons name the same practicals", () => {
  expect(Object.keys(LESSONS).sort()).toEqual([...inLab].sort());
  expect(CATALOGUE.map((e) => e.id).sort()).toEqual([...inLab].sort());
});

describe.each(inLab)("%s's lesson details", (practical) => {
  test("it has 3 or 4 goals, a difficulty and a time", () => {
    const l = LESSONS[practical]?.lesson;
    expect(l, `${practical} has no lesson details`).toBeDefined();
    expect([3, 4]).toContain(l!.goals.length);
    expect(hasMessage(`lesson.difficulty.${l!.difficulty}`)).toBe(true);
    expect(Number.isInteger(l!.minutes) && l!.minutes > 0).toBe(true);
  });

  test("each goal is said in words, on its own step, in the order of the steps", () => {
    const { lesson, params } = LESSONS[practical]!;
    const steps = lesson.goals.map((g) => g.step);
    expect(steps).toEqual(shownSteps().filter((s) => steps.includes(s)));
    for (const s of steps) {
      expect(hasMessage(`lesson.${practical}.${s}`)).toBe(true);
      expect(t(`lesson.${practical}.${s}` as MessageKey, params)).not.toContain("{");
    }
  });

  test("its lab records what is open as each step is finished", () => {
    const file = practical === "simple-pendulum" ? "lab-screen.tsx" : `${practical}/screen.tsx`;
    const read = (f: string) => readFileSync(join(LAB, f), "utf8");
    const records = /dispatch\(\{ type: "complete-step" \}, \[\s*lessonStep\(/;
    const screen = read(file);
    // A step is finished by the lab's shared part (use-lab.tsx), which records it, or by the
    // screen itself. A screen that uses the shared part finishes no step another way.
    if (screen.includes("useLab(")) {
      expect(read("use-lab.tsx")).toMatch(records);
      expect(screen).not.toContain("complete-step");
    } else expect(screen).toMatch(records);
  });
});

describe("a goal's tick", () => {
  const attempt: Attempt = {
    id: "a",
    experimentId: "simple-pendulum",
    mode: "guided",
    seed: 1,
    createdAt: 0,
    updatedAt: 0,
    formatVersion: 1,
    experimentVersion: "1.0.0",
  };
  const at = (step: Step): NewEvent[] => [
    { kind: "step.complete", data: { step } },
    ...(step === "build" ? [{ kind: "step.go-to", data: { step: "measure" } }] : []),
  ];
  const go = (step: Step): NewEvent => ({ kind: "step.go-to", data: { step } });
  // To Measure, by finishing and leaving each step before it.
  const toMeasure: NewEvent[] = [
    ...at("introduction"),
    go("build"),
    lessonStep("build"),
    ...at("build"),
  ];
  const hint: NewEvent = {
    kind: "coach.hint",
    data: {
      hint: "findings.pendulum.countFromOne",
      rule: "pendulum-count-from-one",
      skill: "measurement",
      level: "hint",
    },
  };
  const table: NewEvent = { kind: "table.start", data: { layout: "standard", columns: [] } };
  const mistake = [
    { rule: "pendulum-count-from-one", skill: "measurement", severity: "error" } as const,
  ];
  const states = (news: NewEvent[], completed: Step[]) =>
    lessonProgress(
      PENDULUM_LESSON,
      attempt,
      news.map((e, i): LabEvent => ({
        ...e,
        id: `${i}`,
        attemptId: "a",
        seq: i,
        device: "d",
        at: i,
      })),
      completed,
    ).map((p) => p.state);

  test("waits until its step is finished", () => {
    expect(states([], [])).toEqual(["todo", "todo", "todo", "todo"]);
  });

  test("comes when the step is finished with nothing open", () => {
    expect(states([...toMeasure, lessonStep("measure")], ["build", "measure"])).toEqual([
      "done",
      "done",
      "todo",
      "todo",
    ]);
  });

  test("still comes when the mistake was made and put right first", () => {
    expect(states([...toMeasure, hint, lessonStep("measure")], ["build", "measure"])[1]).toBe(
      "put-right",
    );
  });

  test("waits when the step is finished with the mistake open, and comes once it is put right", () => {
    const open = [...toMeasure, hint, lessonStep("measure", mistake)];
    expect(states(open, ["build", "measure"])[1]).toBe("not-yet");
    expect(states([...open, lessonStep("measure")], ["build", "measure"])[1]).toBe("put-right");
  });

  test("does not wait for another skill's mistake, or for a note", () => {
    const other = lessonStep("measure", [{ rule: "x", skill: "graph", severity: "error" }]);
    const good = lessonStep("measure", [{ rule: "x", skill: "measurement", severity: "good" }]);
    expect(states([...toMeasure, other], ["measure"])[1]).toBe("done");
    expect(states([...toMeasure, good], ["measure"])[1]).toBe("done");
  });

  test("is not held back, or called put right, by what the lab drew for the student", () => {
    const small = { rule: "graph-scale-small", skill: "graph", severity: "warning" } as const;
    const drawn = { sheet: true, plotted: false, line: false, triangle: false };
    expect(aboutLabsDrawing([small], drawn)).toEqual([small]);
    expect(aboutLabsDrawing([small], { ...drawn, sheet: false })).toEqual([]);
    const raised: NewEvent = {
      kind: "coach.hint",
      data: { hint: "graph.scaleSmall", rule: small.rule, skill: "graph", level: "hint" },
    };
    const run = [
      ...toMeasure,
      ...at("measure"),
      go("tabulate"),
      ...at("tabulate"),
      go("plot"),
      table,
      raised,
      lessonStep("plot", [small], [small]),
    ];
    expect(states(run, ["plot"])[2]).toBe("done");
    // Finished again later, the drawing counts as the student's: the goal stays ticked.
    expect(states([...run, lessonStep("plot", [small])], ["plot"])[2]).toBe("done");
    // The same scale, chosen by the student, does hold it back.
    expect(states([...toMeasure, table, lessonStep("plot", [small])], ["plot"])[2]).toBe("not-yet");
  });

  test("waits for a results table where the work starts from one", () => {
    const passed = [lessonStep("measure"), lessonStep("plot"), lessonStep("analyse")];
    const steps: Step[] = ["build", "measure", "tabulate", "plot", "analyse"];
    expect(states([...toMeasure, ...passed], steps)).toEqual([
      "done",
      "done",
      "not-yet",
      "not-yet",
    ]);
    expect(states([...toMeasure, ...passed, table], steps)).toEqual([
      "done",
      "done",
      "done",
      "done",
    ]);
  });
});
