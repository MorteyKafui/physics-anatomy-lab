import { describe, expect, test } from "bun:test";

import {
  decideExam,
  EMPTY_EXAM,
  examProjection,
  replay,
  type Attempt,
  type LabEvent,
} from "../src";

const exam: Attempt = {
  id: "x",
  experimentId: "simple-pendulum",
  mode: "exam",
  seed: 3,
  createdAt: 0,
  updatedAt: 0,
  formatVersion: 1,
  experimentVersion: "1.0.0",
};
const ev = (kind: string, at: number, data: unknown = {}): LabEvent =>
  ({ id: `e${at}`, attemptId: "x", seq: at, device: "d", at, kind, data }) as LabEvent;

describe("the exam clock", () => {
  test("starts once and is handed in once, each at the moment it was recorded", () => {
    const state = replay(examProjection, exam, [
      ev("exam.start", 1000),
      ev("exam.start", 2000),
      ev("exam.hand-in", 3000, { auto: false }),
      ev("exam.hand-in", 4000, { auto: true }),
    ]);
    expect(state).toEqual({ startedAt: 1000, handedInAt: 3000, auto: false, partB: {} });
  });

  test("a hand-in before the start is ignored", () => {
    expect(replay(examProjection, exam, [ev("exam.hand-in", 10)])).toEqual(EMPTY_EXAM);
  });

  test("only an exam attempt has a clock, and it runs in order", () => {
    expect(decideExam("guided", EMPTY_EXAM, { type: "start" }).ok).toBe(false);
    expect(decideExam("exam", EMPTY_EXAM, { type: "hand-in", auto: false }).ok).toBe(false);
    expect(decideExam("exam", EMPTY_EXAM, { type: "start" })).toEqual({
      ok: true,
      events: [{ kind: "exam.start", data: {} }],
    });
    const started = { ...EMPTY_EXAM, startedAt: 5 };
    expect(decideExam("exam", started, { type: "start" }).ok).toBe(false);
    expect(decideExam("exam", started, { type: "hand-in", auto: true }).ok).toBe(true);
    expect(
      decideExam("exam", { ...started, handedInAt: 9 }, { type: "hand-in", auto: false }).ok,
    ).toBe(false);
  });
});

describe("part (b), marked by the candidate", () => {
  const handedIn = { ...EMPTY_EXAM, startedAt: 5, handedInAt: 9 };
  const mark = (question: string, had: boolean) =>
    ({ type: "mark-part-b", question, had }) as const;

  test("waits for the hand-in, when the model answers are shown", () => {
    expect(decideExam("exam", { ...EMPTY_EXAM, startedAt: 5 }, mark("mass", true)).ok).toBe(false);
    expect(decideExam("exam", handedIn, mark("mass", true))).toEqual({
      ok: true,
      events: [{ kind: "exam.mark-part-b", data: { question: "mass", had: true } }],
    });
    expect(decideExam("exam", handedIn, mark("not a question", true)).ok).toBe(false);
  });

  test("can be changed, and one written before the hand-in is ignored", () => {
    const state = replay(examProjection, exam, [
      ev("exam.start", 1000),
      ev("exam.mark-part-b", 1500, { question: "mass", had: true }),
      ev("exam.hand-in", 3000, { auto: false }),
      ev("exam.mark-part-b", 4000, { question: "seconds", had: true }),
      ev("exam.mark-part-b", 5000, { question: "seconds", had: false }),
      ev("exam.mark-part-b", 6000, { question: 7, had: true }),
    ]);
    expect(state.partB).toEqual({ seconds: false });
    expect(state.handedInAt).toBe(3000);
  });
});
