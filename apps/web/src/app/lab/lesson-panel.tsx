"use client";

import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lesson";
import type { Lesson } from "@pa/experiments/lesson";
import { cn } from "@pa/ui/lib/utils";
import { CheckIcon, ClockIcon } from "@pa/ui/icons";

import { ticked, type GoalProgress } from "./lesson-progress";

/**
 * The lesson details in the lab (LessonDetails board): a "You'll learn" button with a square
 * for each goal, and the list it opens, with the practical's difficulty and time. Loaded
 * after the bench (lazy-panels.tsx), with its words.
 */

/** A goal's words: "lesson.<practical>.<step>", with the practical's own numbers. */
export const goalText = (
  experimentId: string,
  step: string,
  params: Record<string, string | number> = {},
) => t(`lesson.${experimentId}.${step}` as MessageKey, params);

const stepName = (step: string) => t(`lab.steps.${step}` as MessageKey);

const fact =
  "inline-flex items-center gap-1.5 border border-border bg-background px-2 py-0.5 text-xs text-soft";

/** The difficulty as one to three bars, filled to its level. */
export function DifficultyBars({ level }: { level: Lesson["difficulty"] }) {
  const n = { introductory: 1, intermediate: 2, advanced: 3 }[level];
  return (
    <span aria-hidden className="inline-flex items-end gap-0.5">
      {[6, 9, 12].map((h, i) => (
        <i
          key={h}
          className={cn("block w-[3px]", i < n ? "bg-foreground" : "bg-muted-foreground/50")}
          style={{ height: h }}
        />
      ))}
    </span>
  );
}

/**
 * The list's button in the lab's header. On a laptop's width it is its label alone, so the header
 * keeps to one row; a screen reader always hears how many goals are done.
 */
export function LessonButton({
  progress,
  open,
  onToggle,
}: {
  progress: readonly GoalProgress[];
  open: boolean;
  onToggle: () => void;
}) {
  const n = progress.filter((p) => ticked(p.state)).length;
  const total = progress.length;
  return (
    <button
      type="button"
      data-lesson-button
      aria-expanded={open}
      aria-controls="lesson-goals"
      onClick={onToggle}
      className="flex h-9 items-center gap-2 border border-border bg-surface px-2.5 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span>{t("lesson.title")}</span>
      <span className="sr-only">{t("lesson.button", { n, total })}</span>
      <span aria-hidden className="flex items-center gap-2 md:hidden min-[1440px]:flex">
        <span className="flex gap-[3px]">
          {progress.map((p) => (
            <i
              key={p.goal.step}
              className={cn(
                "block size-2 border-[1.5px]",
                ticked(p.state) ? "border-ok bg-ok" : "border-muted-foreground",
              )}
            />
          ))}
        </span>
        <span className="font-mono text-xs">{t("lesson.count", { n, total })}</span>
      </span>
    </button>
  );
}

export function LessonPanel({
  experimentId,
  lesson,
  progress,
  params,
  fresh,
}: {
  experimentId: string;
  lesson: Lesson;
  progress: readonly GoalProgress[];
  /** The practical's own numbers in its goals' words (the pendulum's swings). */
  params?: Record<string, string | number>;
  /** The goal that has just ticked, drawn in once. */
  fresh?: string;
}) {
  const n = progress.filter((p) => ticked(p.state)).length;
  return (
    <section
      id="lesson-goals"
      aria-labelledby="lesson-goals-h"
      className="flex flex-col gap-2.5 border-b border-border bg-surface px-5 py-3"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 id="lesson-goals-h" className="m-0 font-display text-base font-bold">
          {t("lesson.title")}
        </h2>
        <span className={fact}>
          <DifficultyBars level={lesson.difficulty} />
          <span className="sr-only">{t("lesson.difficulty.label")}: </span>
          {t(`lesson.difficulty.${lesson.difficulty}`)}
        </span>
        <span className={fact}>
          <ClockIcon className="size-3.5" aria-hidden />
          {t("lesson.minutes.short", { minutes: lesson.minutes })}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("lesson.count", { n, total: progress.length })} · {t("lesson.how")}
        </span>
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 md:grid-cols-2 xl:grid-cols-4">
        {progress.map((p) => {
          const done = ticked(p.state);
          const step = stepName(p.goal.step);
          const isFresh = p.goal.step === fresh && done;
          return (
            <li
              key={p.goal.step}
              data-goal={p.goal.step}
              data-state={p.state}
              className={cn(
                "flex items-start gap-2.5 border bg-background px-3 py-2.5",
                isFresh ? "pa-goal-fresh border-ok" : "border-border",
                p.state === "not-yet" && "border-warn",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "mt-px flex size-5 flex-none items-center justify-center border-[1.5px]",
                  done ? "border-ok bg-ok text-background" : "border-muted-foreground",
                  p.state === "not-yet" && "border-warn",
                )}
              >
                {done && <CheckIcon className="size-3.5" strokeWidth={3} />}
              </span>
              <span className="text-sm leading-snug">
                <span className="block font-mono text-[11px] text-muted-foreground">{step}</span>
                {goalText(experimentId, p.goal.step, params)}
                <span className="sr-only">
                  {" "}
                  (
                  {t(
                    p.state === "put-right"
                      ? "lesson.state.putRight"
                      : p.state === "not-yet"
                        ? "lesson.state.notYet"
                        : done
                          ? "lesson.state.done"
                          : "lesson.state.todo",
                  )}
                  )
                </span>
                {p.state === "put-right" && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {t("lesson.note.putRight", { step })}
                  </span>
                )}
                {p.state === "not-yet" && (
                  <span className="mt-1 block text-xs text-warn">
                    {t("lesson.note.notYet", { step })}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The note that a goal has just ticked, in the frame's status corner with "Fig. n taken". */
export function LessonTicked({
  experimentId,
  step,
  params,
}: {
  experimentId: string;
  step: string;
  params?: Record<string, string | number>;
}) {
  return (
    <div
      data-lesson-ticked
      className="flex max-w-[420px] items-start gap-3 bg-foreground px-3.5 py-3 text-sm text-background"
    >
      <CheckIcon className="mt-0.5 size-4 flex-none" strokeWidth={3} aria-hidden />
      <span>
        {t("lesson.ticked", { goal: goalText(experimentId, step, params), step: stepName(step) })}
      </span>
    </div>
  );
}
