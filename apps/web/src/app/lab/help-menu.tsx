"use client";
// The rail's help button (design/mockups/AI.dc.html): a hint from the coach, which works
// offline, Fix the experiment (FixExperiment board), and the lab's tour where it has one.
import { t } from "@pa/i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@pa/ui/components/popover";
import { Tip } from "@pa/ui/components/tip";
import { CircleHelpIcon } from "@pa/ui/icons";
import Link from "next/link";
import { lazy, Suspense, useState } from "react";

/** The keys, loaded with the menu's first opening. */
const BenchKeys = lazy(() => import("./bench-keys"));

export function HelpMenu({
  onHint,
  coachOn,
  onTour,
  onStepTour,
  stepName,
  fixHref,
}: {
  onHint: () => void;
  /** Exam mode turns the coach off. */
  coachOn: boolean;
  /** Replays the lab's first-run tour, where the lab has one. */
  onTour?: () => void;
  /** Shows the current step's own tour, where the practical has one. */
  onStepTour?: () => void;
  /** The current step's name, for the step tour's note. */
  stepName?: string;
  /** The practical's Fix the experiment screen (FixExperiment board). */
  fixHref?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!coachOn) return null;
  const pick = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const item = "flex flex-col gap-0.5 px-3.5 py-3 text-left";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tip side="right" name={t("lab.help.label")} does={t("lab.tip.help")}>
        <PopoverTrigger
          aria-label={t("lab.help.label")}
          data-tour="help"
          className="flex size-11 items-center justify-center text-muted-foreground hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <CircleHelpIcon className="size-5" aria-hidden />
        </PopoverTrigger>
      </Tip>
      <PopoverContent align="end" side="right" className="w-72 gap-0 p-0">
        <button type="button" className={`${item} hover:bg-muted`} onClick={pick(onHint)}>
          <span className="font-semibold">{t("lab.help.hint")}</span>
          <span className="text-xs text-muted-foreground">{t("lab.help.hintNote")}</span>
        </button>
        {onStepTour && (
          <button
            type="button"
            className={`${item} border-t border-border hover:bg-muted`}
            onClick={pick(onStepTour)}
          >
            <span className="font-semibold">{t("lab.help.stepTour")}</span>
            <span className="text-xs text-muted-foreground">
              {t("lab.help.stepTourNote", { step: stepName ?? "" })}
            </span>
          </button>
        )}
        {fixHref && (
          <Link
            href={fixHref}
            className={`${item} border-t border-border hover:bg-muted`}
            onClick={() => setOpen(false)}
          >
            <span className="font-semibold">{t("lab.help.fix")}</span>
            <span className="text-xs text-muted-foreground">{t("lab.help.fixNote")}</span>
          </Link>
        )}
        {onTour && (
          <button
            type="button"
            className={`${item} border-t border-border hover:bg-muted`}
            onClick={pick(onTour)}
          >
            <span className="font-semibold">{t("lab.help.tour")}</span>
            <span className="text-xs text-muted-foreground">{t("lab.help.tourNote")}</span>
          </button>
        )}
        <details className="border-t border-border">
          <summary className="cursor-pointer px-3.5 py-3 font-semibold hover:bg-muted">
            {t("lab.help.keys")}
          </summary>
          <Suspense fallback={null}>
            <BenchKeys />
          </Suspense>
        </details>
      </PopoverContent>
    </Popover>
  );
}
