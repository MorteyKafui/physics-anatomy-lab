"use client";

// The pieces of a lab's guide and its coach that are the same in every experiment. An experiment
// gives its words (the start of their keys) and what is its own.
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import { TriangleAlertIcon } from "@pa/ui/icons";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { offersFix } from "./coach-tries";
import { msg, msgOrKey } from "./message";
import type { Advice } from "@pa/engine";

type Params = Record<string, string | number>;

/** Brings an element that has just appeared into view (one function, so React calls it on mount only). */
export const reveal = (el: HTMLElement | null) =>
  el?.scrollIntoView({ block: "nearest", behavior: "smooth" });

export function GuideTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-2xl leading-tight font-bold">{children}</h2>;
}

/** What the coach has to say about one mistake. */
export function WarnCard({
  title,
  children,
  ...rest
}: { title: string; children: ReactNode } & Omit<ComponentProps<"div">, "title" | "className">) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
      {...rest}
    >
      <span className="flex items-center gap-2 font-semibold text-warn">
        <TriangleAlertIcon className="size-4" aria-hidden />
        {title}
      </span>
      {children}
    </div>
  );
}

/** A finding as the coach words it. `row` is the table row it is about, as the student numbers it. */
export function FindingCard({
  finding: f,
  row,
  demonstrate,
}: {
  finding: { key: string; params?: Params };
  row: number | "";
  demonstrate: boolean;
}) {
  const params = { ...f.params, row };
  return (
    <WarnCard title={msgOrKey(`${f.key}.title`, params)}>
      <span className="text-soft">{msgOrKey(`${f.key}.detail`, params)}</span>
      {demonstrate && hasMessage(`${f.key}.demonstrate`) && (
        <span className="text-muted-foreground">{msg(`${f.key}.demonstrate`, params)}</span>
      )}
    </WarnCard>
  );
}

/** A wrong move on the bench: why it is wrong, "Show me", and from the second try "Fix it for me". */
export function BenchNote({
  advice: { finding: f, level },
  tries,
  shown,
  onShow,
  onFix,
  before,
  after,
  first,
}: {
  advice: Advice;
  tries: Readonly<Record<string, number>>;
  /** The student has asked to be shown. */
  shown: boolean;
  onShow: () => void;
  onFix: () => void;
  /** The experiment's own words, before and after the coach's worked example. */
  before?: ReactNode;
  after?: ReactNode;
  /** The experiment's own button, before "Show me". */
  first?: ReactNode;
}) {
  const canFix = offersFix(tries, f.rule, true);
  return (
    <WarnCard title={msgOrKey(`${f.key}.title`, f.params)}>
      <span className="text-foreground">{msgOrKey(`${f.key}.detail`, f.params)}</span>
      {before}
      {(level === "demonstrate" || shown) && hasMessage(`${f.key}.demonstrate`) && (
        <span className="text-soft">{msg(`${f.key}.demonstrate`, f.params)}</span>
      )}
      {after}
      {canFix && <span className="text-sm text-danger">{t("lab.coach.secondTry")}</span>}
      <div className="flex flex-wrap gap-2">
        {first}
        <Button variant="outline" onClick={onShow}>
          {t("lab.coach.showMe")}
        </Button>
        {canFix && <Button onClick={onFix}>{t("lab.coach.fixForMe")}</Button>}
      </div>
    </WarnCard>
  );
}

/** The bench coach's notes, brought into view as the first one comes. */
export function BenchNotes({ children }: { children: ReactNode }) {
  return (
    <div data-bench-coach ref={reveal} className="flex w-full max-w-xl flex-col gap-3">
      {children}
    </div>
  );
}

/** The desk a drill or the shelf stands on, in the middle of the lab. */
export function OpenDesk({ tour, children }: { tour: "drill" | "shelf"; children: ReactNode }) {
  return (
    <section
      data-tour={tour}
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      {children}
    </section>
  );
}

/** The guide while the parts are picked from the shelf: how many so far, and which. */
export function ShelfGuide({
  words,
  picked,
  total,
  all,
  bar = false,
  onDone,
}: {
  words: string;
  /** The names of the parts picked, in the order the experiment lists them. */
  picked: readonly string[];
  total: number;
  /** Everything the experiment needs is picked. */
  all: boolean;
  /** Draws how far along the student is. */
  bar?: boolean;
  onDone: () => void;
}) {
  return (
    <>
      <GuideTitle>{msg(`${words}.shelf.bench`)}</GuideTitle>
      <span className="font-mono text-sm text-muted-foreground">
        {msg(`${words}.shelf.count`, { n: picked.length, total })}
      </span>
      {bar && (
        <div className="h-1 bg-border" aria-hidden>
          <div
            className="h-full bg-primary"
            style={{ width: `${(100 * picked.length) / total}%` }}
          />
        </div>
      )}
      <ul className="flex flex-col gap-1 text-sm">
        {picked.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <Button disabled={!all} onClick={onDone}>
        {msg(`${words}.shelf.start`)}
      </Button>
    </>
  );
}

/** The readings so far, one row each. */
export function ReadingsSoFar({
  words,
  columns,
  rows,
}: {
  words: string;
  /** Each column's name in its key, and the cells of each row in the same order. */
  columns: readonly string[];
  rows: readonly { id: string; cells: readonly string[] }[];
}) {
  if (!rows.length)
    return <span className="text-sm text-soft">{msg(`${words}.measure.none`)}</span>;
  return (
    <table className="w-full border-collapse font-mono text-sm" data-readings-table>
      <caption className="pb-1.5 text-left font-sans text-xs text-muted-foreground">
        {msg(`${words}.measure.table.caption`)}
      </caption>
      <thead>
        <tr className="text-left text-muted-foreground">
          {columns.map((c) => (
            <th key={c} scope="col" className="border border-border px-2 py-1 font-normal">
              {msg(`${words}.measure.table.${c}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            {r.cells.map((cell, i) => (
              <td key={i} className="border border-border px-2 py-1">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The way to the report. */
export function ReportLink({ id }: { id: string }) {
  return (
    <Link
      data-tour="report"
      href={`/lab/${id}/report`}
      className="flex h-9 items-center self-start bg-primary px-3 text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {t("report.open")}
    </Link>
  );
}

/** The Report step's guide. */
export function ReportGuide({ id }: { id: string }) {
  return (
    <>
      <GuideTitle>{t("lab.steps.report" as MessageKey)}</GuideTitle>
      <p className="text-soft">{t("report.openHint")}</p>
      <ReportLink id={id} />
    </>
  );
}

/** The ways on from the explanation: the sheets, checking your own data and, in practice, an exam. */
export function LabLinks({ id, mode }: { id: string; mode: string }) {
  const link = (page: string, label: string) => (
    <Link
      href={`/lab/${id}/${page}`}
      className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {label}
    </Link>
  );
  return (
    <>
      {link("sheets", t("sheets.link"))}
      {link("check", t("labData.check.link"))}
      {mode !== "exam" && link("exam", t("exam.try"))}
    </>
  );
}

/** The Explanation tab: the equation, its symbols, and what the graph is for. */
export function Explanation({
  words,
  params,
  id,
  mode,
  equation,
  long = false,
  symbols = [],
  last = "graph",
}: {
  words: string;
  params?: Params;
  id: string;
  mode: string;
  equation: string;
  /** An equation too long for the usual size. */
  long?: boolean;
  symbols?: readonly string[];
  /** The key of its last paragraph. */
  last?: "graph" | "given";
}) {
  return (
    <>
      <GuideTitle>{msg(`${words}.explain.title`)}</GuideTitle>
      <p className="text-soft">{msg(`${words}.explain.text`)}</p>
      <div className="flex flex-col gap-2.5 border border-border bg-background p-4">
        <span className={`text-center font-mono ${long ? "text-[18px]" : "text-[22px]"}`}>
          {equation}
        </span>
        {symbols.length > 0 && (
          <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-2.5 gap-y-1 text-sm text-soft">
            {symbols.map((s) => (
              <span key={s} className="contents">
                <span className="font-mono text-foreground">{s}</span>
                <span>{msg(`${words}.explain.${s}`)}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      <p className="text-soft">{msg(`${words}.explain.${last}`, params)}</p>
      <LabLinks id={id} mode={mode} />
    </>
  );
}

/** The Tips tab. */
export function Tips({
  words,
  tips = ["1", "2", "3", "4", "5"],
}: {
  words: string;
  tips?: readonly string[];
}) {
  return (
    <>
      <GuideTitle>{msg(`${words}.tips.title`)}</GuideTitle>
      <ul className="flex list-disc flex-col gap-2 pl-4.5">
        {tips.map((k) => (
          <li key={k}>{msg(`${words}.tips.${k}`)}</li>
        ))}
      </ul>
    </>
  );
}

/** What the coach says to do next: at Build the next step, at Measure the next reading. */
export function NextNote({ of, children }: { of: "step" | "reading"; children: ReactNode }) {
  // A reading's note changes at every one: it keeps its height, so the controls under it stay put.
  return of === "step" ? (
    <p data-next-step className="border border-primary bg-accent-wash px-3.5 py-2.5 text-sm">
      {children}
    </p>
  ) : (
    <p
      data-next-reading
      className="min-h-[82px] border border-primary bg-accent-wash px-3.5 py-2.5 text-sm"
    >
      {children}
    </p>
  );
}

/** Keeps the place of what it holds while there is no use for it, so what is under it stays put. */
export function KeepsPlace({ shown, children }: { shown: boolean; children: ReactNode }) {
  return <div className={shown ? "contents" : "invisible flex flex-col"}>{children}</div>;
}
