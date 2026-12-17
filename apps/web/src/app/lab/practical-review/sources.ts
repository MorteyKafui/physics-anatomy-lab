// What Review needs of each practical other than the pendulum (FixExperiment board, "Review: every
// practical"): its results as the student found them, the value the apparatus is marked with where
// there is one, and the mistakes still in the result. Worked out by the practical's own exam
// marking (`<practical>Run`), so Review, the exam and the report all judge a run the same way.
import type { Finding, Quantity } from "@pa/analysis";
import type { Attempt, LabEvent } from "@pa/engine";
import {
  convergingLens,
  hotSolid,
  methodOfMixtures,
  ohmsLaw,
  solidWorld,
  typedQuantity,
} from "@pa/experiments";

import { lensRun } from "../converging-lens/exam/facts";
import { pinsRun } from "../converging-lens-pins/exam/facts";
import { mixturesRun } from "../method-of-mixtures/exam/facts";
import { solidRun } from "../method-of-mixtures-solid/exam/facts";
import { ohmsLawRun } from "../ohms-law/exam/facts";
import { answerText } from "../report/shared";

/** One result of a run: the student's, and the apparatus's own value where it is marked. */
export interface ReviewResult {
  id: string;
  /** As the student wrote it, or as worked out for them at Auto; undefined until found. */
  text: string | undefined;
  value: number | undefined;
  /** The value on the apparatus, in SI, and as the lab writes it; none where nothing is marked. */
  marked?: { value: number; text: string };
}

export interface PracticalRun {
  results: ReviewResult[];
  /** Mistakes in the run as it stands: in the readings, the table, the graph and the answers. */
  findings: Finding[];
}

type Answers = Record<string, { value: string; unit: string } | undefined>;
type Expected = Partial<Record<string, Quantity>>;

function result(
  id: string,
  unit: string,
  answers: Answers,
  expected: Expected,
  marked?: ReviewResult["marked"],
): ReviewResult {
  const worked = expected[id];
  const value = worked ? (typedQuantity(answers[id], worked)?.value ?? worked.value) : undefined;
  return { id, text: answerText(answers[id], worked, unit), value, ...(marked ? { marked } : {}) };
}

const findingsOf = (r: {
  procedure: readonly Finding[];
  facts: { table: readonly Finding[]; graph: readonly Finding[]; analysis: readonly Finding[] };
}) => [...r.procedure, ...r.facts.table, ...r.facts.graph, ...r.facts.analysis];

/** The lens the lab hands out is marked with its nominal focal length. */
const LENS_MARK = {
  value: convergingLens.lens.focalLength,
  text: `${(convergingLens.lens.focalLength * 100).toFixed(1)} cm`,
};

export const REVIEW_SOURCES: Record<string, (a: Attempt, e: readonly LabEvent[]) => PracticalRun> =
  {
    [ohmsLaw.id]: (a, e) => {
      const r = ohmsLawRun(a, e);
      const answers = r.answers as Answers;
      const expected = r.expected as Expected;
      return {
        // The cells are marked with their e.m.f.; the internal resistance is not marked.
        results: [
          result("E", "V", answers, expected, {
            value: ohmsLaw.cell.emf,
            text: `${ohmsLaw.cell.emf.toFixed(1)} V`,
          }),
          result("r", "Ω", answers, expected),
        ],
        findings: findingsOf(r),
      };
    },
    [convergingLens.id]: (a, e) => {
      const r = lensRun(a, e);
      return {
        results: [result("f", "cm", r.answers as Answers, r.expected as Expected, LENS_MARK)],
        findings: findingsOf(r),
      };
    },
    "converging-lens-pins": (a, e) => {
      const r = pinsRun(a, e);
      return {
        results: [result("f", "cm", r.answers as Answers, r.expected as Expected, LENS_MARK)],
        findings: findingsOf(r),
      };
    },
    [methodOfMixtures.id]: (a, e) => {
      // The calorimeter's water equivalent is what the student finds: nothing is marked with it.
      const r = mixturesRun(a, e);
      return {
        results: [result("W", "cm³", r.answers as Answers, r.expected as Expected)],
        findings: findingsOf(r),
      };
    },
    [hotSolid.id]: (a, e) => {
      // The metal is named, with its c, once the student has found c (decision 7).
      const r = solidRun(a, e);
      const c = solidWorld(a.seed).metal.c;
      return {
        results: [
          result("c", "J kg⁻¹ K⁻¹", r.answers as Answers, r.expected as Expected, {
            value: c,
            text: `${c} J kg⁻¹ K⁻¹`,
          }),
        ],
        findings: findingsOf(r),
      };
    },
  };
