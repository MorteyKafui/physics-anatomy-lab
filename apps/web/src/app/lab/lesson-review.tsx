"use client";

import { coachProjection, replay, type Attempt, type LabEvent } from "@pa/engine";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lesson";
import { cn } from "@pa/ui";
import { CheckIcon } from "@pa/ui/icons";
import { useMemo } from "react";

import { lessonProgress, ticked } from "./lesson-progress";
import { LESSONS } from "./lessons";

const STATE_LINE = {
  todo: "lesson.review.todo",
  done: "lesson.review.done",
  "put-right": "lesson.review.putRight",
  "not-yet": "lesson.review.notYet",
} as const;

/**
 * "What you learned" in Review (LessonDetails board): whether each goal ticked first time, was put
 * right, or is not yet done, with the mistakes the coach raised, from the attempt's own events.
 */
export function LessonReview({
  experiment,
  attempt,
  events,
}: {
  experiment: string;
  attempt: Attempt;
  events: readonly LabEvent[];
}) {
  const { lesson, params } = LESSONS[experiment]!;
  const progress = useMemo(
    () =>
      lessonProgress(
        lesson,
        attempt,
        events,
        replay(coachProjection, attempt, [...events]).completed,
      ),
    [lesson, attempt, events],
  );
  // An exam has no coach, and a what-if run starts at Measure: neither has goals.
  if (attempt.mode !== "guided") return null;
  return (
    <section
      aria-labelledby="lesson-review-h"
      className="flex flex-col gap-1 border border-border bg-surface px-4 py-3"
    >
      <h2 id="lesson-review-h" className="font-display text-lg font-bold">
        {t("lesson.review.title")}
      </h2>
      <p className="text-xs text-muted-foreground">{t("lesson.review.from")}</p>
      <ul className="flex flex-col">
        {progress.map(({ goal, state, hints }) => {
          const step = t(`lab.steps.${goal.step}`);
          // Each mistake once, as the coach last worded it.
          const raised = [...new Map(hints.map((h) => [h.rule, h])).values()];
          return (
            <li
              key={goal.step}
              data-goal={goal.step}
              data-state={state}
              className="flex gap-3 border-b border-border py-2.5 last:border-b-0"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 flex size-5 flex-none items-center justify-center border-[1.5px]",
                  ticked(state)
                    ? "border-ok bg-ok text-background"
                    : state === "not-yet"
                      ? "border-warn"
                      : "border-muted-foreground",
                )}
              >
                {ticked(state) && <CheckIcon className="size-3.5" strokeWidth={3} />}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold">
                  {t(`lesson.${experiment}.${goal.step}` as MessageKey, params)}
                </span>
                <span
                  className={cn(
                    "text-xs",
                    state === "not-yet" ? "text-warn" : "text-muted-foreground",
                  )}
                >
                  {t(STATE_LINE[state], { step })}
                </span>
                {(state === "put-right" || state === "not-yet") && raised.length > 0 && (
                  <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-soft">
                    {raised.map((h) => (
                      <li key={h.rule}>
                        {t("lesson.review.coach")}:{" "}
                        {hasMessage(`${h.key}.title`)
                          ? t(`${h.key}.title` as MessageKey, h.params)
                          : step}
                      </li>
                    ))}
                    {state === "put-right" && <li>{t("lesson.review.closed", { step })}</li>}
                  </ol>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
