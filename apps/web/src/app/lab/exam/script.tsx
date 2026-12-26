"use client";

import type { Step } from "@pa/engine";
import { EXAM_MINUTES, type MarkedSection } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/exam";
import { cn } from "@pa/ui";
import { Button, buttonVariants } from "@pa/ui/components/button";
import { CheckIcon, MinusIcon, XIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { save } from "../snapshot-export";

import { answerKey, type ExamPaper } from "./paper";
import { PRACTISE, weakest, type Sitting } from "./sitting";

const sectionName = (s: MarkedSection) => t(`exam.section.${s.id}` as MessageKey);
const dateOf = (at: number) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(at);

function MarkedPart({ paper, s }: { paper: ExamPaper; s: MarkedSection }) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-border pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="m-0 text-lg font-bold">{sectionName(s)}</h2>
        <span className="font-mono text-lg whitespace-nowrap">
          {s.got} / {s.of}
        </span>
      </div>
      <span aria-hidden className="block h-2 bg-raised">
        <span
          className="block h-full bg-foreground"
          style={{ width: `${(100 * s.got) / s.of}%` }}
        />
      </span>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[15px]">
        {s.items.map((m) => {
          const full = m.got === m.of;
          const part = !full && m.got > 0;
          const Icon = full ? CheckIcon : part ? MinusIcon : XIcon;
          const lost = paper.lostText(m);
          return (
            <li key={m.id} className="flex items-start gap-2.5">
              <Icon
                aria-hidden
                strokeWidth={3}
                className={cn(
                  "mt-1 size-4 shrink-0",
                  full ? "text-ok" : part ? "text-warn" : "text-danger",
                )}
              />
              <span className="flex flex-1 flex-col">
                <span>{paper.itemText(m.id)}</span>
                {lost && <span className="text-soft">{lost}</span>}
              </span>
              <span className="font-mono text-soft">
                {m.got}/{m.of}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Part (b), each answer beside its model: the candidate says whether they had it. */
function PartB({
  paper,
  sitting,
  wrote,
  onMark,
}: {
  paper: ExamPaper;
  sitting: Sitting;
  wrote: (id: string) => string;
  onMark: (question: string, had: boolean) => void;
}) {
  const { partB, marked } = sitting;
  const answered = paper.followUps.filter((q) => partB[q.id] !== undefined);
  return (
    <section aria-labelledby="exam-part-b-marks" className="flex flex-col gap-4">
      <h2 id="exam-part-b-marks" className="m-0 font-display text-2xl font-bold">
        {t("exam.partB.title")}
      </h2>
      <p className="m-0 text-base text-soft">{t("exam.partB.lead", { of: marked.of })}</p>
      {paper.followUps.map((q, i) => (
        <div
          key={q.id}
          data-part-b={q.id}
          className="flex flex-col gap-2.5 border-t border-border pt-4"
        >
          <p id={`part-b-${q.id}`} className="m-0 text-base font-semibold">
            {i + 1}. {q.q}
          </p>
          {wrote(q.id) ? (
            <p className="m-0 text-base whitespace-pre-line">
              <span className="block text-sm text-muted-foreground">{t("exam.partB.wrote")}</span>
              {wrote(q.id)}
            </p>
          ) : (
            <p className="m-0 text-base text-muted-foreground">{t("exam.partB.blank")}</p>
          )}
          <p className="m-0 text-base text-soft">
            <span className="block text-sm text-muted-foreground">{t("exam.partB.model")}</span>
            {q.a}
          </p>
          <div role="group" aria-labelledby={`part-b-${q.id}`} className="flex gap-2">
            {([true, false] as const).map((had) => (
              <Button
                key={String(had)}
                variant="outline"
                className="min-h-11 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
                aria-pressed={partB[q.id] === had}
                onClick={() => onMark(q.id, had)}
              >
                {t(had ? "exam.partB.had" : "exam.partB.missed")}
              </Button>
            ))}
          </div>
        </div>
      ))}
      <p role="status" className="m-0 min-h-6 font-medium">
        {answered.length === paper.followUps.length &&
          t("exam.partB.tally", {
            n: answered.filter((q) => partB[q.id]).length,
            of: paper.followUps.length,
          })}
      </p>
    </section>
  );
}

/**
 * The marked script (redesign board, ADR 0060): the mark, each section and why marks were lost, what
 * to practise next, part (b) beside its model answers, and the earlier sittings (`children`).
 */
export function Script({
  paper,
  sitting,
  onMark,
  onAgain,
  onPractise,
  review,
  children,
}: {
  paper: ExamPaper;
  sitting: Sitting;
  onMark: (question: string, had: boolean) => void;
  onAgain: () => void;
  onPractise: (step?: Step) => void;
  /** The review of this run, mistake by mistake, where it is the run the lab has open. */
  review: string | undefined;
  children: ReactNode;
}) {
  const { marked, used, partB, texts } = sitting;
  const [toast, setToast] = useState<string>();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 6000);
    return () => clearTimeout(timer);
  }, [toast]);
  const weak = weakest(marked);
  const wrote = (id: string) => (texts[answerKey(id)] ?? "").trim();
  const usedText = t("exam.timeUsedValue", { used, of: EXAM_MINUTES });

  const download = async () => {
    const [{ scriptPdf }, { loadFonts }] = await Promise.all([
      import("./pdf"),
      import("../report/pdf"),
    ]);
    const pdf = await scriptPdf(
      {
        title: `${paper.title}: ${t("exam.script").toLowerCase()}`,
        date: new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(
          sitting.attempt.createdAt,
        ),
        got: marked.got,
        of: marked.of,
        timeUsed: usedText,
        sections: marked.sections,
        itemText: paper.itemText,
        lostText: paper.lostText,
        followUps: paper.followUps.map(({ id, q, a }) => ({
          q,
          a,
          wrote: wrote(id),
          had: partB[id],
        })),
      },
      await loadFonts(),
      "a4",
    );
    save(pdf.bytes, `${paper.id}-exam-script.pdf`, "application/pdf");
    setToast(pdf.pages === 1 ? t("exam.made.one") : t("exam.made", { pages: pdf.pages }));
  };

  return (
    <main className="mx-auto grid w-full max-w-[1320px] items-start gap-x-12 gap-y-9 px-4 py-7 md:px-10 md:py-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section
        data-print
        data-theme="site"
        aria-label={t("exam.script")}
        className="flex flex-col gap-6 bg-surface px-5 py-7 text-foreground md:px-10 md:py-9"
      >
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b-2 border-foreground pb-2.5 text-sm font-medium">
          <span>{paper.title}</span>
          <span>{usedText}</span>
        </div>
        <p className="m-0 font-mono text-[clamp(72px,8vw,116px)] leading-[0.9] font-medium tracking-[-0.07em]">
          <span className="sr-only">{t("exam.mark")} </span>
          {marked.got}
          <span className="text-[0.35em] tracking-normal text-soft"> / {marked.of}</span>
        </p>
        <p className="m-0 text-sm text-soft">{t("exam.markedBy")}</p>
        {marked.sections.map((s) => (
          <MarkedPart key={s.id} paper={paper} s={s} />
        ))}
      </section>

      <div className="flex flex-col gap-10">
        <section aria-labelledby="exam-next" className="flex flex-col gap-4">
          <h2 id="exam-next" className="m-0 font-display text-2xl font-bold">
            {t("exam.next.title")}
          </h2>
          <p className="m-0 text-base text-soft">
            {marked.got === 0
              ? t("exam.next.none")
              : weak
                ? t(weak.of - weak.got === 1 ? "exam.next.one" : "exam.next.most", {
                    section: sectionName(weak).toLowerCase(),
                    n: weak.of - weak.got,
                    of: weak.of,
                  })
                : t("exam.next.full")}
          </p>
          <div className="flex flex-wrap gap-2">
            {marked.got === 0 ? (
              <Button className="min-h-11" onClick={() => onPractise()}>
                {t("exam.backToPractice")}
              </Button>
            ) : weak ? (
              <Button className="min-h-11" onClick={() => onPractise(PRACTISE[weak.id])}>
                {t("exam.next.practise", { step: t(`lab.steps.${PRACTISE[weak.id]}`) })}
              </Button>
            ) : (
              <Link prefetch={false} href="/exam" className={cn(buttonVariants(), "min-h-11")}>
                {t("exam.next.another")}
              </Link>
            )}
            <Button variant="outline" className="min-h-11" onClick={onAgain}>
              {t("exam.again")}
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => void download()}>
              {t("exam.download")}
            </Button>
            {review && (
              <Link
                prefetch={false}
                href={review}
                className={cn(buttonVariants({ variant: "outline" }), "min-h-11")}
              >
                {t("exam.review")}
              </Link>
            )}
          </div>
        </section>
        <PartB paper={paper} sitting={sitting} wrote={wrote} onMark={onMark} />
        {children}
      </div>
      <div
        role="status"
        className="pointer-events-none fixed right-4 bottom-4 z-40 md:right-7 md:bottom-7"
      >
        {toast && (
          <div className="max-w-[380px] bg-foreground px-4 py-3 text-sm text-background">
            {toast}
          </div>
        )}
      </div>
    </main>
  );
}

/** Every sitting of this exam on this device, newest first. */
export function Sittings({
  sittings,
  shown,
  onSee,
}: {
  sittings: readonly Sitting[];
  shown: string | undefined;
  onSee: (s: Sitting) => void;
}) {
  const head = "py-2 pr-3 font-medium";
  return (
    <section aria-labelledby="exam-sittings" className="flex flex-col gap-3">
      <h2 id="exam-sittings" className="m-0 font-display text-2xl font-bold">
        {t("exam.sittings.title")}
      </h2>
      <p className="m-0 text-base text-soft">{t("exam.sittings.lead")}</p>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            <th className={head}>{t("exam.sittings.date")}</th>
            <th className={head}>{t("exam.sittings.mark")}</th>
            <th className={head}>{t("exam.sittings.time")}</th>
            <th className="py-2">
              <span className="sr-only">{t("exam.sittings.see")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sittings.map((s) => {
            const date = dateOf(s.attempt.createdAt);
            return (
              <tr key={s.attempt.id} data-sitting className="border-b border-border">
                <td className="h-12 pr-3">{date}</td>
                <td className="pr-3 font-mono text-base whitespace-nowrap">
                  {s.marked.got} / {s.marked.of}
                </td>
                <td className="pr-3 whitespace-nowrap">
                  {t("exam.sittings.minutes", { n: s.used })}
                </td>
                <td className="text-right">
                  {s.attempt.id === shown ? (
                    <span className="text-muted-foreground">{t("exam.sittings.shown")}</span>
                  ) : (
                    <Button
                      variant="link"
                      className="min-h-11 px-0"
                      aria-label={t("exam.sittings.seeLabel", { date })}
                      onClick={() => onSee(s)}
                    >
                      {t("exam.sittings.see")}
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
