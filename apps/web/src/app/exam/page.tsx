import { EXAM_MINUTES } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/exam";
import type { Metadata } from "next";
import Link from "next/link";

import { CATALOGUE, type Entry } from "../experiments/catalogue";
import { PracticalsGrid } from "../experiments/practicals-grid";
import { SiteFrame } from "../experiments/site-frame";
import { Hour } from "../lab/exam/hour";
import { absolute } from "../site";

export const metadata: Metadata = {
  title: `${t("exam.page.title")} · Physics Anatomy`,
  description: t("exam.page.description"),
  alternates: { canonical: absolute("/exam") },
};

/** One exam's card: the experiment's own apparatus, its name, and the way in. */
function ExamCard({ e }: { e: Entry }) {
  const heading = `exam-${e.id}`;
  const { figure } = e.card;
  return (
    <article
      aria-labelledby={heading}
      className="group relative flex h-full min-w-0 flex-col bg-white"
    >
      <div
        className="relative flex h-[200px] items-center overflow-hidden px-3 pt-10 pb-3"
        style={{ background: `color-mix(in srgb, var(--pa-topic-${e.topic}) 14%, white)` }}
      >
        <span className="absolute top-3 left-3.5 flex items-center gap-[7px] text-[13px] text-[var(--pa-on-paper)]">
          <span className="size-[9px]" style={{ background: `var(--pa-topic-${e.topic})` }} />
          {t(`catalogue.topic.${e.topic}` as MessageKey)}
        </span>
        <svg
          data-figure="paper"
          viewBox={figure.viewBox}
          aria-hidden
          className="mx-auto block h-full max-w-full overflow-visible transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-focus-within:scale-[1.04] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          style={{ width: figure.width }}
        >
          {figure.draw()}
        </svg>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-[18px] pt-[18px] pb-5">
        <h2
          id={heading}
          className="m-0 font-display text-[21px] leading-[1.15] font-bold tracking-[-0.015em]"
        >
          {/* The whole card opens the exam: the link stretches over it. */}
          <Link
            prefetch={false}
            href={`/lab/${e.id}/exam`}
            className="text-[var(--pa-on-paper)] no-underline after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]"
          >
            {e.title}
          </Link>
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[var(--pa-on-paper-muted)]">{e.aim}</p>
        <span className="mt-auto flex items-baseline justify-between gap-3 pt-1 text-sm font-medium">
          <span className="underline underline-offset-[3px] group-hover:no-underline">
            {t("exam.page.sit")}
          </span>
          <span className="font-mono text-[var(--pa-on-paper-muted)]">
            {t("exam.minutes", { n: EXAM_MINUTES })}
          </span>
        </span>
      </div>
    </article>
  );
}

/**
 * Every exam in one place (redesign board `exam.html`, ADR 0060). It lists the catalogue, as the
 * experiments' page does, so it grows with it.
 */
export default function ExamsPage() {
  return (
    <SiteFrame current="page" area="exam">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-8 pt-[72px] pb-[104px] max-[520px]:px-4 max-[520px]:pt-12">
        <div className="grid items-end gap-x-14 gap-y-8 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-[0.92] font-extrabold tracking-[-0.035em]">
              {t("exam.page.title")}
            </h1>
            <p className="m-0 max-w-[34em] text-lg leading-normal text-[var(--pa-on-paper-muted)]">
              {t("exam.page.lead")}
            </p>
          </div>
          <div data-theme="site" className="flex flex-col gap-4 text-foreground">
            <p className="m-0 font-display text-2xl font-bold">{t("exam.rules.title")}</p>
            <Hour />
          </div>
        </div>
        <PracticalsGrid
          intro={null}
          label={t("exam.page.list")}
          withNoneYet={false}
          cards={CATALOGUE.map((e) => ({
            id: e.id,
            topic: e.topic,
            node: <ExamCard e={e} />,
          }))}
        />
      </div>
    </SiteFrame>
  );
}
