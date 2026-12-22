import type { Attempt, LabEvent, Step } from "@pa/engine";

import type { ReportContent } from "../report/content";
import type { ReportFacts } from "../report/shared";

/**
 * Your notes (redesign board, step 7, ADR 0059): what a student's own readings say about their
 * work. Built the same way for every experiment (build.ts) from the facts its report works out.
 */
export interface Note {
  /** Which note it is, for tests and keys: "result", "good", "mistake-…", "certain", "again" … */
  id: string;
  title: string;
  /** One paragraph each. */
  text: string[];
  /** The number the note is about, and a few words under it. */
  figure?: string;
  small?: string;
  /** Things put right, one line each. */
  list?: string[];
  /** Something worth going back for. */
  go?: { step: Step; label: string };
}

/** What an experiment gives; everything else is shared. */
export interface ExperimentNotes {
  id: string;
  /** Its report: the notes are written from the same facts. */
  report: (attempt: Attempt, events: readonly LabEvent[]) => ReportContent;
  /**
   * What its method protected the student from, where that is not how far the readings are spread
   * along a line: timing many swings, a large rise in temperature.
   */
  good?: (attempt: Attempt, events: readonly LabEvent[], facts: ReportFacts) => Note | undefined;
  /** Its graph is a curve read at one point, so no reading is judged by its distance from a line. */
  curve?: boolean;
}
