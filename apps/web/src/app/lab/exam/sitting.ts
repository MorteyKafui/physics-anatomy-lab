import {
  eventsBefore,
  examProjection,
  replay,
  reportProjection,
  type Attempt,
  type LabEvent,
  type Step,
} from "@pa/engine";
import { EXAM_MINUTES, type MarkedSection } from "@pa/experiments";

import type { ExamPaper, MarkedScript } from "./paper";

/** The events up to the hand-in: the script is marked as it was handed in, and never changes. */
export function asHandedIn(events: readonly LabEvent[]): LabEvent[] {
  const handIn = events.find((e) => e.kind === "exam.hand-in");
  return handIn ? [...eventsBefore(events, handIn), handIn] : [...events];
}

/** One sitting of an exam: its marked script and what was written. Undefined for any other run. */
export function sittingOf(
  paper: ExamPaper,
  { attempt, events }: { attempt: Attempt; events: readonly LabEvent[] },
) {
  if (attempt.mode !== "exam") return undefined;
  const exam = replay(examProjection, attempt, events);
  if (exam.startedAt === undefined || exam.handedInAt === undefined) return undefined;
  const handedIn = asHandedIn(events);
  return {
    attempt,
    /** Part (b), as they have marked it since. */
    partB: exam.partB,
    marked: paper.mark(attempt, handedIn),
    texts: replay(reportProjection, attempt, handedIn).texts,
    used: Math.min(EXAM_MINUTES, Math.ceil((exam.handedInAt - exam.startedAt) / 60_000)),
  };
}
export type Sitting = NonNullable<ReturnType<typeof sittingOf>>;

/** The step where each section of the script is learnt. */
export const PRACTISE: Record<MarkedSection["id"], Step> = {
  diagram: "build",
  tabulation: "tabulate",
  graph: "plot",
  calculations: "analyse",
};

/** The section that lost the most marks, the earliest of equals: where practice pays. */
export function weakest(script: MarkedScript): MarkedSection | undefined {
  const lost = (s: MarkedSection) => s.of - s.got;
  const worst = script.sections.reduce<MarkedSection | undefined>(
    (w, s) => (!w || lost(s) > lost(w) ? s : w),
    undefined,
  );
  return worst && lost(worst) > 0 ? worst : undefined;
}
