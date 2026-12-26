import { t } from "@pa/i18n";
import { cn, Logo } from "@pa/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import type { SheetContent } from "./content";
import type { RevisionEffectLine, RevisionRowContent } from "./revision";
import type { SheetFigures } from "./screen";

/**
 * The revision sheet on screen, in colour (design/mockups/RevisionSheet.dc.html): the same words
 * and numbers as its PDF (revision-pdf.ts), as a page whose "See it" links open the lab.
 */

const MUTED = "text-[var(--pa-on-paper-muted)]";
const LINE = "border-[var(--pa-paper-line)]";
const ARROW = { up: "↑", down: "↓", same: "" } as const;
/** High and low are said in words and by the arrow; the colour only repeats it. */
const ARROW_COLOUR = {
  up: "text-[var(--pa-graph-fit)]",
  down: "text-[var(--pa-graph-triangle)]",
  same: "",
} as const;

function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-1.5">
      <h3 className="font-display text-base leading-tight font-bold">
        {title}
        {note && <span className={cn("ml-2 font-sans text-xs font-normal", MUTED)}>({note})</span>}
      </h3>
      {children}
    </section>
  );
}

function Effect({ dir, text }: RevisionEffectLine) {
  return (
    <span className={cn("block", dir !== "same" && "font-semibold")}>
      {dir !== "same" && (
        <span aria-hidden className={ARROW_COLOUR[dir]}>
          {ARROW[dir]}{" "}
        </span>
      )}
      {text}
    </span>
  );
}

const CELL = "block py-0.5 sm:table-cell sm:px-1.5 sm:py-2 sm:align-top";

function Row({ row }: { row: RevisionRowContent }) {
  const label = (text: string) => <span className={cn("sm:hidden", MUTED)}>{text}: </span>;
  return (
    <tr className={cn("block border-b py-2 sm:table-row sm:py-0", LINE)}>
      <td className={CELL}>
        {row.effects.map((e) => (
          <Effect key={e.text} {...e} />
        ))}
        <span className={cn("block font-mono text-xs", MUTED)}>{row.detail}</span>
      </td>
      <td className={CELL}>
        {label(t("revision.col.cause"))}
        {row.cause}
      </td>
      <td className={CELL}>
        {label(t("revision.col.fix"))}
        {row.fix}
      </td>
      <td className={cn(CELL, "sm:text-right sm:whitespace-nowrap")}>
        <Link
          href={row.href}
          className="inline-block py-1 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--pa-on-paper)] sm:py-0"
        >
          {t("revision.seeIt", { n: row.n, step: row.stepName })}
        </Link>
      </td>
    </tr>
  );
}

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-1 pl-4">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

export function RevisionPage({
  content,
  figures,
}: {
  content: SheetContent;
  figures: SheetFigures;
}) {
  const r = content.revision;
  const Bench = figures.main.Figure;
  const Graph = figures.steps.at(-1)!.Figure;
  const tall = figures.main.size.height > figures.main.size.width;
  const moves = r.rows.filter((row) => row.changes);
  const still = r.rows.filter((row) => !row.changes);
  return (
    <article
      data-print
      aria-label={t("revision.pageLabel", { name: content.name })}
      className="flex w-full max-w-[860px] flex-col gap-5 bg-[var(--pa-paper)] px-4 py-5 text-[13px] leading-normal text-[var(--pa-on-paper)] sm:px-9 sm:py-8"
    >
      <header className="flex items-start gap-4 border-b-2 border-[var(--pa-on-paper)] pb-2.5">
        <div className="min-w-0">
          <span className={cn("font-mono text-xs", MUTED)}>
            {content.number} · {t("revision.kicker")}
          </span>
          <h2 className="font-display text-[26px] leading-tight font-bold">{content.name}</h2>
          <p className={cn("m-0 text-xs", MUTED)}>{r.subtitle}</p>
        </div>
        <div className={cn("ml-auto flex shrink-0 flex-col items-end gap-1 text-xs", MUTED)}>
          <span className="text-[var(--pa-on-paper)]">
            <Logo size={18} />
          </span>
          <span className="hidden sm:block">{t("revision.motto")}</span>
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Part title={t("revision.formula")}>
          <div className="flex flex-col gap-1 border border-[var(--pa-on-paper)] px-3 py-2.5 font-mono">
            <span className="text-lg leading-snug">{r.formula}</span>
            <span className="text-sm">{r.formula2}</span>
          </div>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5">
            {r.symbols.map((s) => (
              <div key={s.k} className="contents">
                <dt className="font-mono">{s.k}</dt>
                <dd className="m-0">{s.v}</dd>
              </div>
            ))}
          </dl>
        </Part>
        <Part title={t("revision.bench")}>
          <div className={cn("flex gap-2.5", tall ? "items-end" : "flex-col")}>
            {/* The step stills on this page fade every part not at work (figures.tsx), with rules that
                reach the whole page: here every part is drawn in full. */}
            <div
              className={cn(
                "shrink-0 border [&_[data-part]]:opacity-100! [&>svg]:block [&>svg]:h-auto [&>svg]:w-full",
                LINE,
                tall ? "w-[118px]" : "w-full",
              )}
            >
              <Bench tone="colour" />
            </div>
            <span className={cn("text-xs", MUTED)}>{r.bench}</span>
          </div>
        </Part>
      </div>

      <Part title={t("revision.plot")}>
        <div className="grid items-start gap-3.5 sm:grid-cols-[190px_minmax(0,1fr)]">
          <div className="max-w-[220px] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full">
            <Graph />
          </div>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            {r.plot.map((p) => (
              <div key={p.k} className="contents">
                <dt className="font-semibold">{p.k}</dt>
                <dd className="m-0">{p.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Part>

      <Part title={t("revision.numbers")}>
        <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
          {r.numbers.map((n) => (
            <li key={n.label} className={cn("flex min-w-0 flex-col border px-2 py-1.5", LINE)}>
              <span className="font-mono text-base sm:text-[17px]">{n.value}</span>
              <span className="text-xs">{n.label}</span>
              <span className={cn("text-xs", MUTED)}>{n.note}</span>
            </li>
          ))}
        </ul>
      </Part>

      <Part title={t("revision.table")}>
        <table className="block w-full border-collapse text-left sm:table">
          <thead className="sr-only sm:not-sr-only sm:table-header-group">
            <tr className="border-b-2 border-[var(--pa-on-paper)]">
              {(["see", "cause", "fix", "practise"] as const).map((c) => (
                <th
                  key={c}
                  scope="col"
                  className="px-1.5 py-1 text-xs font-semibold first:sm:w-[31%] last:sm:text-right"
                >
                  {t(`revision.col.${c}` as "sheets.title")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {moves.map((row) => (
              <Row key={row.cause} row={row} />
            ))}
            {still.length > 0 && (
              <tr className="block sm:table-row">
                <th
                  scope="colgroup"
                  colSpan={4}
                  className="block px-1.5 pt-3 pb-1 text-xs font-semibold max-sm:px-0 sm:table-cell"
                >
                  {t("revision.nil")}
                </th>
              </tr>
            )}
            {still.map((row) => (
              <Row key={row.cause} row={row} />
            ))}
          </tbody>
        </table>
      </Part>

      <div className="grid gap-5 sm:grid-cols-2">
        <Part title={t("revision.precautions")} note={t("revision.precautionsNote")}>
          <Lines lines={r.precautions} />
        </Part>
        <Part title={t("revision.sources")}>
          <Lines lines={r.sources} />
        </Part>
      </div>

      <footer
        className={cn("flex flex-wrap justify-between gap-1.5 border-t pt-2 text-xs", LINE, MUTED)}
      >
        <span>{r.foot}</span>
        <span data-screen-only className="font-mono">
          {t("revision.page", { number: content.number })}
        </span>
      </footer>
    </article>
  );
}
