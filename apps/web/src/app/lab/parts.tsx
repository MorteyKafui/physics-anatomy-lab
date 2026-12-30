"use client";

import { STEPS, type Step } from "@pa/engine";
import { emphasis, t, type MessageKey } from "@pa/i18n";
import { cn, Logo } from "@pa/ui";
import { Tip } from "@pa/ui/components/tip";
import {
  AudioWaveformIcon,
  BookOpenIcon,
  CheckIcon,
  FlaskConicalIcon,
  ListChecksIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
} from "@pa/ui/icons";
import Link from "next/link";
import { memo, useContext, useEffect, useRef, type ReactNode } from "react";

import { SittingNow } from "./exam/sitting-now";

/** A step's panel on the stage: one that scrolls, and one that has all of it (graph, table). */
export const DESK =
  "relative flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6";
export const ON_STAGE = "flex min-w-0 flex-1 flex-col bg-background md:min-h-0";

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

const railItem =
  "flex size-11 items-center justify-center text-muted-foreground transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/**
 * The lab's rail (LabRoom board): home, the experiment shelf, the simulations, the notebook and
 * What if, then help and the settings. Down the side on a wide screen, along the top on a phone.
 */
export const Rail = memo(function Rail({
  experimentId,
  help,
  onShelf,
  shelfOpen,
  onSettings,
  settingsOpen,
  onWhatIf,
  warm,
}: {
  /** The experiment whose notebook the rail opens. */
  experimentId: string;
  /** The help menu. */
  help: ReactNode;
  onShelf: () => void;
  shelfOpen: boolean;
  onSettings: () => void;
  settingsOpen: boolean;
  /** Opens the What if panel; not in an exam. */
  onWhatIf?: () => void;
  /** Fetches a window's code as the pointer or the keyboard reaches its button. */
  warm: Readonly<Record<"shelf" | "settings" | "whatIf", () => void>>;
}) {
  return (
    <nav
      aria-label={t("lab.rail.label")}
      className="flex h-13 shrink-0 items-center gap-0.5 border-b border-border bg-[var(--pa-ink-900)] px-1.5 md:h-auto md:w-16 md:flex-col md:gap-1.5 md:border-r md:border-b-0 md:px-0 md:py-1.5"
    >
      <Tip side="right" name={t("lab.rail.home")} does={t("lab.tip.home")}>
        <Link
          href="/"
          prefetch={false}
          aria-label={t("lab.rail.home")}
          className={cn(railItem, "text-foreground md:mb-2")}
        >
          <Logo size={30} />
        </Link>
      </Tip>
      <Tip side="right" name={t("lab.rail.experiments")} does={t("lab.tip.experiments")}>
        <button
          type="button"
          aria-label={t("lab.rail.experiments")}
          aria-haspopup="dialog"
          aria-expanded={shelfOpen}
          onClick={onShelf}
          onPointerEnter={warm.shelf}
          onFocus={warm.shelf}
          className={cn(railItem, "bg-raised text-foreground")}
        >
          <FlaskConicalIcon className="size-5" aria-hidden />
        </button>
      </Tip>
      <Tip side="right" name={t("lab.rail.simulations")} does={t("lab.tip.simulations")}>
        <Link
          href="/simulations"
          prefetch={false}
          aria-label={t("lab.rail.simulations")}
          className={railItem}
        >
          <AudioWaveformIcon className="size-5" aria-hidden />
        </Link>
      </Tip>
      <Tip side="right" name={t("lab.rail.notebook")} does={t("lab.tip.notebook")}>
        <Link
          href={`/lab/${experimentId}/notebook`}
          aria-label={t("lab.rail.notebook")}
          className={railItem}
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
            onPointerEnter={warm.whatIf}
            onFocus={warm.whatIf}
            className={railItem}
          >
            <SlidersHorizontalIcon className="size-5" aria-hidden />
          </button>
        </Tip>
      )}
      <span className="flex-1" />
      {help}
      <Tip side="right" name={t("lab.settings.title")} does={t("lab.tip.settings")}>
        <button
          type="button"
          data-tour="settings"
          aria-label={t("lab.settings.title")}
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          onClick={onSettings}
          onPointerEnter={warm.settings}
          onFocus={warm.settings}
          className={cn(railItem, "group/cog")}
        >
          <SettingsIcon
            className="size-5 transition-transform duration-500 ease-out group-hover/cog:rotate-60 group-aria-expanded/cog:rotate-60 motion-reduce:transition-none"
            aria-hidden
          />
        </button>
      </Tip>
    </nav>
  );
});

/**
 * The steps, in the lab's one top bar (LabRoom board): the steps the lab has built
 * (lab-steps.ts), in order; a tick when done, a line under the one that is open. Given the same
 * props, it is not drawn again, so a screen that keeps them steady keeps a tap cheap.
 */
export const StepBar = memo(function StepBar({
  steps = STEPS,
  current,
  completed,
  open,
  onGo,
  review,
  name = (step) => t(`lab.steps.${step}` as MessageKey),
}: {
  /** What a step is called in this run: an exam's last is where part (b) is answered. */
  name?: (step: Step) => string;
  steps?: readonly Step[];
  current: Step;
  completed: readonly Step[];
  open: (step: Step) => boolean;
  onGo: (step: Step) => void;
  /** The review after the steps: shown once it has opened (after Analyse). */
  review?: { href: string; open: boolean };
}) {
  const now = useRef<HTMLButtonElement>(null);
  // On a narrow screen the bar slides: keep the open step in sight.
  useEffect(() => {
    const el = now.current;
    const bar = el?.parentElement;
    if (!el || !bar || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2 });
  }, [current]);
  const item =
    "relative flex h-full flex-1 items-center justify-center gap-1.5 px-2 font-medium whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-center after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:after:transition-none 2xl:px-4";
  return (
    <nav
      aria-label={t("lab.steps.label")}
      className="relative order-last flex h-11 w-full items-stretch overflow-x-auto border-t border-border text-sm [scrollbar-width:none] md:order-none md:h-auto md:w-auto md:min-w-0 md:flex-1 md:border-t-0 upright:order-last upright:h-11 upright:w-full upright:flex-none upright:border-t"
    >
      {steps.map((step, i) => {
        const done = completed.includes(step);
        const isCurrent = step === current;
        const reachable = open(step);
        return (
          <button
            key={step}
            ref={isCurrent ? now : undefined}
            type="button"
            onClick={() => reachable && !isCurrent && onGo(step)}
            aria-current={isCurrent ? "step" : undefined}
            aria-disabled={!reachable || undefined}
            className={cn(
              item,
              isCurrent
                ? "text-foreground after:scale-x-100"
                : done
                  ? "text-soft"
                  : "text-muted-foreground",
              reachable ? "hover:bg-raised hover:text-foreground" : "cursor-not-allowed",
            )}
          >
            <span className="sr-only">{String(i + 1).padStart(2, "0")} </span>
            {done && <CheckIcon className="size-3.5 text-ok" strokeWidth={3} aria-hidden />}
            {name(step)}
            {done && <span className="sr-only"> {t("lab.coach.done")}</span>}
          </button>
        );
      })}
      {review?.open && (
        <Link href={review.href} className={cn(item, "text-soft hover:bg-raised")}>
          <ListChecksIcon className="size-4" aria-hidden />
          {t("lab.steps.review")}
        </Link>
      )}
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
  if (useContext(SittingNow)) return null;
  return (
    <div
      data-check={state}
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

/**
 * The set-up, checked as it is built (ADR 0057): each thing a teacher looks at before the readings
 * start, ticking as it comes right on the bench, then one line when they all are.
 */
export function SetUpChecks({
  title,
  checks,
  right,
}: {
  title: string;
  checks: readonly { readonly id: string; readonly ok: boolean; readonly text: string }[];
  right: string;
}) {
  const all = checks.every((c) => c.ok);
  return (
    <section aria-label={title} data-tour="checks" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {checks.map(({ id, ok, text }) => (
          <li
            key={id}
            data-check={id}
            data-ok={ok}
            className={cn("flex items-start gap-2 text-sm", ok ? "text-foreground" : "text-soft")}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
                ok ? "border-ok text-ok" : "border-border",
              )}
            >
              {ok && <CheckIcon className="size-3" />}
            </span>
            <span>
              {text}
              <span className="sr-only">
                {t(ok ? "lab.build.checkDone" : "lab.build.checkToDo")}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className={cn("m-0 text-sm text-ok", !all && "hidden")}>
        {all ? right : ""}
      </p>
    </section>
  );
}
