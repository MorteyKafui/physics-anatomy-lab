import type { Attempt, LabEvent } from "@pa/engine";
import type { Mark, MarkedSection } from "@pa/experiments";
import { hasMessage, t, type MessageKey } from "@pa/i18n";

/**
 * An experiment's exam paper (ADR 0060): its question, how its script is marked, and part (b).
 * Everything else about exam mode is shared, so this is all a new experiment gives.
 */
export interface ExamPaper {
  id: string;
  title: string;
  /** The question: its heading line, lead and numbered parts, in the lab's words. */
  question: { meta: string; lead: string; parts: readonly string[] };
  /** Mark the handed-in run. Pure. */
  mark: (attempt: Attempt, events: readonly LabEvent[]) => MarkedScript;
  /** What a marked item is called, and why its marks were lost. */
  itemText: (id: string) => string;
  lostText: (m: Mark) => string | undefined;
  /** Part (b): the questions that follow the experiment, with their model answers. */
  followUps: readonly { id: string; q: string; a: string }[];
}

export interface MarkedScript {
  sections: MarkedSection[];
  got: number;
  of: number;
}

/** The report section a part (b) answer is written in: kept with the script, like the rest. */
export const answerKey = (question: string) => `answer-${question}`;

type Params = Record<string, string | number>;

/** A paper's words from its own messages, `<X>.question.1` and so on, or the shared ones. */
export function paperWords(X: string) {
  const say = (key: string, params?: Params) => t(key as MessageKey, params);
  const own = (key: string, shared: string, params?: Params) =>
    hasMessage(`${X}.${key}`) ? say(`${X}.${key}`, params) : say(shared, params);
  return {
    question: (minutes: number, params: Params) => ({
      meta: say(`${X}.question.meta`, { minutes }),
      lead: say(`${X}.question.lead`),
      parts: [1, 2, 3, 4, 5, 6].map((n) => say(`${X}.question.${n}`, params)),
    }),
    itemText: (id: string, params?: Params) => own(`item.${id}`, `exam.item.${id}`, params),
    lostText: (m: Mark) =>
      m.lost && own(`lost.${m.lost.key}`, `exam.lost.${m.lost.key}`, m.lost.params),
    followUps: (questions: readonly { id: string; params: Params }[]) =>
      questions.map((q) => ({
        id: q.id,
        q: say(`${X}.q.${q.id}`, q.params),
        a: say(`${X}.a.${q.id}`, q.params),
      })),
  };
}
