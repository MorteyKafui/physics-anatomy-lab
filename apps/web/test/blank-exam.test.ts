import type { Attempt, LabEvent } from "@pa/engine";
import {
  markLensScript,
  markMixturesScript,
  markOhmsLawScript,
  markPinsScript,
  markScript,
  markSolidScript,
  type Mark,
  type MarkedSection,
} from "@pa/experiments";
import { hasMessage } from "@pa/i18n";
import { DEFAULT_ENVIRONMENT } from "@pa/instruments";
import { describe, expect, test } from "bun:test";

import { lensExamFacts } from "../src/app/lab/converging-lens/exam/facts";
import { pinsExamFacts } from "../src/app/lab/converging-lens-pins/exam/facts";
import { examFacts } from "../src/app/lab/exam/facts";
import { mixturesExamFacts } from "../src/app/lab/method-of-mixtures/exam/facts";
import { solidExamFacts } from "../src/app/lab/method-of-mixtures-solid/exam/facts";
import { ohmsLawExamFacts } from "../src/app/lab/ohms-law/exam/facts";
import { reportContent } from "../src/app/lab/report/content";

type Marked = { sections: MarkedSection[]; got: number; of: number };

const MARKERS: Record<string, (a: Attempt, e: readonly LabEvent[]) => Marked> = {
  "simple-pendulum": (a, e) => markScript(examFacts(reportContent(a, e, DEFAULT_ENVIRONMENT.g))),
  "ohms-law": (a, e) => markOhmsLawScript(ohmsLawExamFacts(a, e)),
  "converging-lens": (a, e) => markLensScript(lensExamFacts(a, e)),
  "converging-lens-pins": (a, e) => markPinsScript(pinsExamFacts(a, e)),
  "method-of-mixtures": (a, e) => markMixturesScript(mixturesExamFacts(a, e)),
  "method-of-mixtures-solid": (a, e) => markSolidScript(solidExamFacts(a, e)),
};

const at = 1_760_000_000_000;

describe("a script handed in with nothing done", () => {
  for (const [experimentId, mark] of Object.entries(MARKERS)) {
    const attempt = {
      id: "a",
      experimentId,
      experimentVersion: 1,
      seed: 7,
      mode: "exam",
      createdAt: at,
    } as unknown as Attempt;
    const events = [
      { id: "1", attemptId: "a", seq: 0, at, kind: "exam.start", data: {} },
      { id: "2", attemptId: "a", seq: 1, at: at + 1000, kind: "exam.hand-in", data: {} },
    ] as unknown as LabEvent[];

    test(`${experimentId}: earns no marks, and says why for each one`, () => {
      const m = mark(attempt, events);
      const items: Mark[] = m.sections.flatMap((s) => s.items);
      expect(items.filter((i) => i.got > 0).map((i) => i.id)).toEqual([]);
      expect(m.got).toBe(0);
      expect(items.filter((i) => !i.lost).map((i) => i.id)).toEqual([]);
    });
  }

  test("the shared words cover a script with no readings", () => {
    expect(hasMessage("exam.lost.noReadings")).toBe(true);
  });
});
