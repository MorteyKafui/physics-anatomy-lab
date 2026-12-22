"use client";

import type { Step } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import { CheckIcon, ChevronDownIcon, LinkIcon } from "@pa/ui/icons";
import { useEffect, useRef, useState } from "react";

import { stepPlace } from "./lab-steps";

/**
 * The experiment's name in the top bar (LabRoom board). It opens the shelf, to change experiment.
 * The step and its place are said here for a screen reader; everyone else sees them in the bar.
 */
export function ExperimentName({
  current,
  topic,
  step,
  stepName,
  mode,
  open,
  onOpen,
}: {
  current: string;
  topic: string;
  step: Step;
  /** The step's name in this run, and how the run is counted: an exam has its own. */
  stepName: string;
  mode: string;
  open: boolean;
  onOpen: () => void;
}) {
  return (
    <div className="flex min-w-0 items-stretch max-md:flex-1 md:border-r md:border-border">
      <h1 className="flex min-w-0">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={onOpen}
          className="flex h-14 min-w-0 items-center gap-2.5 px-4 font-semibold hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <span
            aria-hidden
            className="size-2.5 shrink-0"
            style={{ background: `var(--pa-topic-${topic})` }}
          />
          <span className="max-w-60 truncate 2xl:max-w-80">
            {t(`experiments.${current}.title` as MessageKey)}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </h1>
      <span className="sr-only">
        {t("lab.header.stepOf", {
          ...stepPlace(step, mode),
          step: stepName,
        })}
      </span>
    </div>
  );
}

/**
 * Share link (LabOpen board): copies the practical's link, for a teacher to send, and says "Link
 * copied" for a moment. Where the clipboard is not available, it shows the link in a read-only
 * field, selected, to copy by hand.
 */
export function ShareLink({ experimentId }: { experimentId: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const field = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (state === "copied") {
      const id = window.setTimeout(() => setState("idle"), 2500);
      return () => window.clearTimeout(id);
    }
    if (state === "manual") field.current?.select();
  }, [state]);

  const share = async () => {
    const link = `${window.location.origin}/lab/${experimentId}`;
    setUrl(link);
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(link);
      setState("copied");
    } catch {
      setState("manual");
    }
  };

  const copied = state === "copied";
  return (
    <div className="relative">
      <Button variant="outline" className="h-11 gap-2 px-4" onClick={() => void share()}>
        {copied ? <CheckIcon aria-hidden /> : <LinkIcon aria-hidden />}
        {copied ? t("lab.share.copied") : t("lab.share.label")}
      </Button>
      {state === "manual" && (
        <input
          ref={field}
          readOnly
          value={url}
          aria-label={t("lab.share.field")}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setState("idle")}
          onKeyDown={(e) => e.key === "Escape" && setState("idle")}
          className="absolute right-0 bottom-full z-20 mb-1.5 h-9 w-72 max-w-[calc(100vw-4rem)] border border-input bg-surface px-2.5 font-mono text-xs text-foreground"
        />
      )}
      <span role="status" className="sr-only">
        {state === "copied" ? t("lab.share.copied") : ""}
      </span>
    </div>
  );
}
