import type { Attempt, LabEvent } from "@pa/engine";
import { EXAM_PARTS } from "@pa/experiments";
import { hasMessage } from "@pa/i18n";
import "@pa/i18n/exam";
import { describe, expect, test } from "bun:test";

import { CATALOGUE } from "../src/app/experiments/catalogue";
import { answerKey, type ExamPaper } from "../src/app/lab/exam/paper";
import { PAPERS } from "../src/app/lab/exam/papers";
import { sittingOf, weakest } from "../src/app/lab/exam/sitting";

// Every experiment in the catalogue, now and later, has its own exam (ADR 0060): a new one without
// a question, a marking scheme or a part (b) fails here.

const at = 1_760_000_000_000;
const attempt = (experimentId: string) =>
  ({
    id: "a",
    experimentId,
    experimentVersion: 1,
    seed: 7,
    mode: "exam",
    createdAt: at,
  }) as unknown as Attempt;
const event = (seq: number, kind: string, data: unknown = {}) =>
  ({
    id: `e${seq}`,
    attemptId: "a",
    device: "d",
    seq,
    at: at + seq * 60_000,
    kind,
    data,
  }) as unknown as LabEvent;

const wellSaid = (line: string | undefined, where: string) => {
  expect(line, where).toBeTruthy();
  expect(line, where).not.toMatch(/\{\w+\}|undefined|NaN/);
  // A message key shown as itself is one that is missing.
  expect(line, where).not.toMatch(/^(exam|experiments)\.[\w.-]+$/);
  expect(line, where).not.toMatch(/practical/i);
};

test("there is a paper for every experiment, and for nothing else", () => {
  expect(Object.keys(PAPERS).sort()).toEqual(CATALOGUE.map((e) => e.id).sort());
});

describe.each(CATALOGUE.map((e) => e.id))("the exam on %s", (id) => {
  const load = async (): Promise<ExamPaper> => (await PAPERS[id]!()).paper;

  test("asks its own question, with its numbers filled in", async () => {
    const paper = await load();
    expect(paper.id).toBe(id);
    wellSaid(paper.title, "title");
    wellSaid(paper.question.meta, "meta");
    wellSaid(paper.question.lead, "lead");
    expect(paper.question.parts).toHaveLength(6);
    paper.question.parts.forEach((p, i) => wellSaid(p, `part ${i + 1}`));
    // The precautions are marked in every script, so every question asks for them.
    expect(paper.question.parts.join(" ")).toMatch(/two precautions/i);
  });

  test("has a part (b), each question with a model answer it can be kept beside", async () => {
    const { followUps } = await load();
    expect(followUps.length).toBeGreaterThanOrEqual(3);
    for (const { id: question, q, a } of followUps) {
      wellSaid(q, question);
      wellSaid(a, question);
      // The engine keeps an answer as a section of the report, whose names it checks.
      expect(answerKey(question)).toMatch(/^[a-z][a-z-]{0,23}$/);
    }
    expect(new Set(followUps.map((f) => f.id)).size).toBe(followUps.length);
  });

  test("marks a blank script, says what every mark was for, and why it was lost", async () => {
    const paper = await load();
    const events = [event(0, "exam.start"), event(52, "exam.hand-in", { auto: false })];
    const sitting = sittingOf(paper, { attempt: attempt(id), events })!;
    expect(sitting.used).toBe(52);
    expect(sitting.marked.got).toBe(0);
    expect(sitting.marked.of).toBeGreaterThan(20);
    for (const s of sitting.marked.sections) {
      expect(hasMessage(`exam.section.${s.id}`), s.id).toBe(true);
      for (const m of s.items) {
        wellSaid(paper.itemText(m.id), m.id);
        wellSaid(paper.lostText(m), `${m.id}: ${m.lost?.key}`);
      }
    }
  });

  test("keeps what was written before the hand-in, and nothing after it", async () => {
    const paper = await load();
    const [first, second] = paper.followUps;
    const events = [
      event(0, "exam.start"),
      event(5, "report.edit", { section: answerKey(first!.id), text: "In time." }),
      event(6, "report.edit", { section: "precautions", text: "I did this.\nI did that." }),
      event(9, "exam.hand-in", { auto: false }),
      event(10, "report.edit", { section: answerKey(second!.id), text: "Too late." }),
      event(11, "exam.mark-part-b", { question: first!.id, had: true }),
    ];
    const sitting = sittingOf(paper, { attempt: attempt(id), events })!;
    expect(sitting.texts[answerKey(first!.id)]).toBe("In time.");
    expect(sitting.texts[answerKey(second!.id)]).toBeUndefined();
    expect(sitting.partB).toEqual({ [first!.id]: true });
    // Two precautions, two marks; part (b) adds none.
    expect(sitting.marked.got).toBe(2);
  });
});

test("a run that is not an exam, or not handed in, is no sitting", async () => {
  const { paper } = await PAPERS["simple-pendulum"]!();
  const start = [event(0, "exam.start")];
  expect(sittingOf(paper, { attempt: attempt("simple-pendulum"), events: start })).toBeUndefined();
  const practice = { ...attempt("simple-pendulum"), mode: "guided" } as Attempt;
  expect(sittingOf(paper, { attempt: practice, events: start })).toBeUndefined();
});

test("what to practise next is the section that lost most, the earlier of two equals", () => {
  const section = (id: string, got: number, of: number) => ({ id, got, of, items: [] });
  const script = (...sections: ReturnType<typeof section>[]) =>
    ({ sections, got: 0, of: 0 }) as unknown as Parameters<typeof weakest>[0];
  expect(weakest(script(section("diagram", 2, 2), section("graph", 5, 8)))?.id).toBe("graph");
  expect(weakest(script(section("tabulation", 7, 10), section("graph", 5, 8)))?.id).toBe(
    "tabulation",
  );
  expect(weakest(script(section("diagram", 2, 2)))).toBeUndefined();
});

test("every part of the hour has a name short enough for the clock", () => {
  for (const { id } of EXAM_PARTS) expect(hasMessage(`exam.hour.${id}`), id).toBe(true);
});
