"use client";

import { EXAM_PARTS, examClock } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/exam";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { FileTextIcon } from "@pa/ui/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@pa/ui/components/dialog";
import { useEffect, useRef, useState } from "react";

/** "41:12" from milliseconds. */
export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * The exam's bar in the lab (redesign board, ADR 0060): the clock, the hour's parts as a track with
 * the one the guide expects now lit, the question, and Hand in. At five minutes left the clock
 * turns amber; at the end it hands the script in itself.
 */
export function ExamBar({
  startedAt,
  onHandIn,
  question,
  onQuestion,
}: {
  startedAt: number;
  onHandIn: (auto: boolean) => void;
  /** Whether the question is showing beside the bench, and the button that puts it away. */
  question: boolean;
  onQuestion: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState(false);
  const [said, setSaid] = useState<string>();
  const handedIn = useRef(false);
  const warned = useRef(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const clock = examClock(startedAt, now);
  useEffect(() => {
    if (clock.over && !handedIn.current) {
      handedIn.current = true;
      onHandIn(true);
    } else if (clock.left <= 5 * 60_000 && !warned.current) {
      warned.current = true;
      setSaid(t("exam.fiveLeft"));
    }
  }, [clock.over, clock.left, onHandIn]);
  const ending = clock.left <= 5 * 60_000;
  const part = EXAM_PARTS[clock.part]!;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2 md:h-[60px] md:flex-nowrap md:py-0">
      <div
        role="timer"
        aria-label={t("exam.clock")}
        className="flex min-w-0 items-center gap-x-4 max-md:flex-1 xl:min-w-[21rem]"
      >
        <span className="sr-only">{t("exam.left")} </span>
        <span
          className={cn(
            "font-mono text-[32px] leading-none font-medium tracking-[-0.05em] tabular-nums",
            ending && "text-warn",
          )}
        >
          {mmss(clock.left)}
        </span>
        <span className="flex min-w-0 flex-col text-sm leading-snug">
          <span className="truncate">{t(`exam.hour.${part.id}` as MessageKey)}</span>
          <span className="truncate text-muted-foreground">
            {t("exam.partLeft", { left: mmss(clock.partLeft) })}
          </span>
        </span>
        <span className="sr-only">{t("exam.coachOff")}</span>
      </div>
      <div aria-hidden className="hidden min-w-0 flex-1 gap-[3px] xl:flex">
        {EXAM_PARTS.map((p, i) => (
          <span
            key={p.id}
            style={{ flex: `${p.minutes} 1 0` }}
            className={cn(
              "min-w-0 truncate border-t-4 pt-1 text-[13px]",
              i < clock.part && "border-ok text-muted-foreground",
              i === clock.part && "border-primary text-foreground",
              i > clock.part && "border-input text-muted-foreground",
            )}
          >
            {t(`exam.hour.${p.id}` as MessageKey)}
          </span>
        ))}
      </div>
      <span className="hidden flex-1 md:block xl:hidden" />
      <Button
        variant="outline"
        className="min-h-11 max-md:w-11 max-md:px-0"
        aria-label={t("lab.exam.question")}
        aria-expanded={question}
        aria-controls="exam-question"
        onClick={onQuestion}
      >
        <FileTextIcon aria-hidden />
        <span className="max-md:hidden">{t("lab.exam.question")}</span>
      </Button>
      <Button
        className="min-h-11 bg-foreground px-4 font-semibold text-background hover:bg-soft"
        onClick={() => setConfirm(true)}
      >
        {t("exam.handIn")}
      </Button>
      <p role="status" className="sr-only">
        {said}
      </p>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent showCloseButton={false} className="text-sm sm:max-w-[420px]">
          <DialogTitle className="text-base font-semibold">{t("exam.handInTitle")}</DialogTitle>
          <DialogDescription className="text-soft">
            {t("exam.handInBody", { left: mmss(clock.left) })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              {t("exam.keepWorking")}
            </Button>
            <Button
              className="font-semibold"
              onClick={() => {
                setConfirm(false);
                handedIn.current = true;
                onHandIn(false);
              }}
            >
              {t("exam.handIn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
