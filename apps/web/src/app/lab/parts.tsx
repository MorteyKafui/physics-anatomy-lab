"use client";

import { STEPS, type Step } from "@pa/engine";
import { emphasis, t, type MessageKey } from "@pa/i18n";
import { cn, Logo } from "@pa/ui";
import { Tip } from "@pa/ui/components/tip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@pa/ui/components/tooltip";
import {
  BookOpenIcon,
  CheckIcon,
  FlaskConicalIcon,
  ListChecksIcon,
  LockIcon,
  SlidersHorizontalIcon,
} from "@pa/ui/icons";
import Link from "next/link";
import { memo, type ReactNode } from "react";
import type { StepMarks } from "./bench-labels";

/** A message with **emphasis** rendered as <b>. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {emphasis(text).map((part, i) =>
        part.strong ? <b key={i}>{part.text}</b> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}

const railItem = "flex size-11 items-center justify-center text-muted-foreground";

/**
 * The app rail (desktop): logo, sections and help. Sections not built yet are left out.
 * It is drawn again only when its section changes, not at every tap in the lab.
 */
export const Rail = memo(function Rail({
  current,
  experimentId = "simple-pendulum",
  help,
  onWhatIf,
}: {
  current: "lab" | "notebook";
  /** The practical whose notebook the rail opens. */
  experimentId?: string;
  /** The lab's help menu, where a lab has one. */
  help?: ReactNode;
  /** Opens the lab's What if panel, where a lab has one. On a phone it is in the header. */
  onWhatIf?: () => void;
}) {
  const here = (on: boolean) =>
    cn(railItem, on && "border-l-2 border-primary bg-raised text-foreground");
  return (
    <nav
      aria-label={t("lab.rail.label")}
      className="hidden w-16 shrink-0 flex-col items-center gap-1.5 border-r border-border bg-[var(--pa-ink-900)] py-3.5 md:flex"
    >
      <Tip side="right" name={t("lab.rail.home")} does={t("lab.tip.home")}>
        <Link
          href="/"
          prefetch={false}
          aria-label={t("lab.rail.home")}
          className={cn(railItem, "mb-2.5 text-foreground")}
        >
          <Logo size={30} />
        </Link>
      </Tip>
      <Tip side="right" name={t("lab.rail.experiments")} does={t("lab.tip.experiments")}>
        <Link
          href="/lab/simple-pendulum"
          aria-current={current === "lab" ? "page" : undefined}
          aria-label={t("lab.rail.experiments")}
          className={here(current === "lab")}
        >
          <FlaskConicalIcon className="size-5" aria-hidden />
        </Link>
      </Tip>
      <Tip side="right" name={t("lab.rail.notebook")} does={t("lab.tip.notebook")}>
        <Link
          href={`/lab/${experimentId}/notebook`}
          aria-current={current === "notebook" ? "page" : undefined}
          aria-label={t("lab.rail.notebook")}
          className={here(current === "notebook")}
        >
          <BookOpenIcon className="size-5" aria-hidden />
        </Link>
      </Tip>
      {onWhatIf && (
        <Tip side="right" name={t("lab.whatIf.open")} does={t("lab.tip.whatIf")}>
          <button
            type="button"
            aria-label={t("lab.whatIf.open")}
            onClick={onWhatIf}
            className={cn(railItem, "hover:bg-raised hover:text-foreground")}
          >
            <SlidersHorizontalIcon className="size-5" aria-hidden />
          </button>
        </Tip>
      )}
      <span className="flex-1" />
      {help}
    </nav>
  );
});

/**
 * The step strip along the bottom: done, current, open or not yet open. It shows the steps the
 * practical's lab has built (lab-steps.ts), numbered in order. Given the same props, it is not
 * drawn again, so a screen that keeps them steady keeps a tap cheap.
 */
export const StepStrip = memo(function StepStrip({
  steps = STEPS,
  current,
  completed,
  open,
  onGo,
  review,
  marks,
}: {
  /** The steps to show: all ten unless the lab leaves some out. */
  steps?: readonly Step[];
  current: Step;
  completed: readonly Step[];
  open: (step: Step) => boolean;
  onGo: (step: Step) => void;
  /** The review after the ten steps: where it is, and whether it has opened (after Analyse). */
  review?: { href: string; open: boolean };
  /** The practical's Tricky steps and each step's time (GoodBadLabels board), once loaded. */
  marks?: StepMarks;
}) {
  return (
    <nav
      aria-label={t("lab.steps.label")}
      className="relative flex gap-2 overflow-x-auto border-t border-border bg-[var(--pa-ink-900)] px-5 py-2.5"
    >
      {steps.map((step, i) => {
        const done = completed.includes(step);
        const isCurrent = step === current;
        const reachable = open(step);
        return (
          <button
            key={step}
            type="button"
            onClick={() => reachable && !isCurrent && onGo(step)}
            aria-current={isCurrent ? "step" : undefined}
            aria-disabled={!reachable || undefined}
            // The time and the Tricky badge describe the step; its name stays "05 Measure".
            aria-describedby={
              marks
                ? `step-time-${step}${marks.tricky.has(step) ? ` step-tricky-${step}` : ""}`
                : undefined
            }
            className={cn(
              "flex shrink-0 items-center gap-2.5 border px-3.5 py-2 text-left pointer-coarse:min-h-11",
              isCurrent
                ? "border-primary bg-raised text-foreground"
                : "border-border text-muted-foreground",
              done && !isCurrent && "text-soft",
              !reachable && "cursor-not-allowed",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 items-center justify-center border-[1.5px] text-xs",
                done
                  ? "border-ok text-ok"
                  : isCurrent
                    ? "border-primary text-accent-text"
                    : "border-input",
              )}
            >
              {done ? (
                <CheckIcon className="size-3" strokeWidth={3} />
              ) : isCurrent ? (
                <span className="size-2 rounded-full bg-primary" />
              ) : null}
            </span>
            <span className="flex flex-col">
              <span className="font-mono text-[11px] text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
                {marks && (
                  <span aria-hidden>
                    {" · "}
                    <span id={`step-time-${step}`} data-step-time>
                      {marks.time(step)}
                    </span>
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1.5">
                {t(`lab.steps.${step}` as MessageKey)}
                {marks?.tricky.has(step) && (
                  <span
                    aria-hidden
                    id={`step-tricky-${step}`}
                    data-tricky-badge
                    className="border border-warn bg-warn-wash px-1 text-[11px] leading-4 text-warn"
                  >
                    {marks.word}
                  </span>
                )}
              </span>
              <span className="sr-only">{done ? t("lab.coach.done") : ""}</span>
            </span>
          </button>
        );
      })}
      {marks && (
        <span
          className="flex shrink-0 items-center px-1 text-xs text-muted-foreground"
          data-step-total
        >
          {marks.total}
        </span>
      )}
      {review &&
        (review.open ? (
          <Link
            href={review.href}
            className="flex shrink-0 items-center gap-2.5 border border-border px-3.5 py-2 text-muted-foreground hover:text-foreground pointer-coarse:min-h-11"
          >
            <ListChecksIcon className="size-5" aria-hidden />
            <span>{t("lab.steps.review")}</span>
          </Link>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-disabled="true"
                  aria-label={`${t("lab.steps.review")}. ${t("lab.steps.reviewLocked")}`}
                  className="flex shrink-0 cursor-not-allowed items-center gap-2.5 border border-border px-3.5 py-2 text-muted-foreground pointer-coarse:min-h-11"
                />
              }
            >
              <LockIcon className="size-4" aria-hidden />
              <span>{t("lab.steps.review")}</span>
            </TooltipTrigger>
            <TooltipContent side="top">{t("lab.steps.reviewLocked")}</TooltipContent>
          </Tooltip>
        ))}
    </nav>
  );
});

/** One line of the step's checklist: done, the one in hand, or still to come. */
export function CheckItem({
  n,
  state,
  children,
}: {
  n: number;
  state: "done" | "current" | "todo";
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 px-2.5 py-2",
        state === "done" && "text-muted-foreground",
        state === "current" && "border border-primary bg-accent-wash text-foreground",
        state === "todo" && "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center border-[1.5px] font-mono text-xs",
          state === "done"
            ? "border-ok text-ok"
            : state === "current"
              ? "border-primary"
              : "border-input",
        )}
      >
        {state === "done" ? (
          <CheckIcon className="size-3.5" strokeWidth={3} aria-label={t("lab.coach.done")} />
        ) : (
          n
        )}
      </span>
      <span>{children}</span>
    </div>
  );
}
