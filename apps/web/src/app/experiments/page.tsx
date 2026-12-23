import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/catalogue";
import type { Metadata } from "next";
import Link from "next/link";

import { absolute } from "../site";
import { CATALOGUE, labLinks, type Entry } from "./catalogue";
import { PracticalsGrid } from "./practicals-grid";
import { page } from "./seo";
import { SiteFrame } from "./site-frame";
import { WarmLink } from "../warm-link";

export const metadata: Metadata = {
  title: `${t("catalogue.title")} · Physics Anatomy`,
  description: t("catalogue.lede"),
  alternates: { canonical: absolute("/experiments") },
};

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/**
 * One practical's card, kept simple: its figure, its title and its aim. The whole card opens the
 * lab (the title's link stretches over it); "Read more", drawn above that link, opens
 * the practical's own page (its aim, apparatus, print sheets, model check and exam).
 */
function PracticalCard({ e }: { e: Entry }) {
  const heading = `practical-${e.id}`;
  const { figure } = e.card;
  return (
    <article
      aria-labelledby={heading}
      className="group relative flex h-full min-w-0 flex-col bg-white"
    >
      <div
        className="relative flex h-[280px] items-center overflow-hidden px-2 pb-3 pt-11"
        style={{ background: `color-mix(in srgb, var(--pa-topic-${e.topic}) 14%, white)` }}
      >
        <span className="absolute left-3.5 top-3 flex items-center gap-[7px] text-[13px] text-[var(--pa-on-paper)]">
          <span className="size-[9px]" style={{ background: `var(--pa-topic-${e.topic})` }} />
          {t(`catalogue.topic.${e.topic}` as MessageKey)}
        </span>
        {/* Every card's drawing is on paper, so the line drawing is light on the light card, as
            the pendulum's always was (data-figure="paper", packages/apparatus figure tokens). */}
        <svg
          data-figure="paper"
          viewBox={figure.viewBox}
          className="mx-auto block h-full max-w-full overflow-visible transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.04] group-focus-within:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-within:scale-100"
          style={{ width: figure.width }}
          role="img"
          aria-label={t(`practicals.figure.${e.id}` as MessageKey)}
        >
          {figure.draw()}
        </svg>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-[18px] pb-5 pt-[18px]">
        <h2
          id={heading}
          className="m-0 font-display text-[21px] font-bold leading-[1.15] tracking-[-0.015em]"
        >
          <WarmLink
            href={labLinks(e.id).open}
            className={`text-[var(--pa-on-paper)] no-underline after:absolute after:inset-0 bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:bg-[length:100%_2px] group-focus-within:bg-[length:100%_2px] motion-reduce:transition-none ${focus}`}
          >
            {e.title}
          </WarmLink>
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[var(--pa-on-paper-muted)]">{e.aim}</p>
        {/* Above the title's stretched link, so it opens the practical's page, not the lab. */}
        <Link
          prefetch={false}
          href={page(e.id)}
          aria-label={t("practicals.readMoreLabel", { title: e.title })}
          className={`relative z-10 mt-auto inline-flex min-h-6 items-center self-start text-sm font-medium text-[var(--pa-on-paper)] underline underline-offset-[3px] hover:no-underline ${focus}`}
        >
          {t("practicals.readMore")}
        </Link>
      </div>
    </article>
  );
}

/** The practicals (design/mockups/Practicals.dc.html): every lab that exists, by topic. */
export default function ExperimentsPage() {
  return (
    <SiteFrame current="page">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-8 pb-[104px] pt-[72px] max-[520px]:px-4 max-[520px]:pt-12">
        <PracticalsGrid
          intro={
            <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] font-extrabold leading-[0.92] tracking-[-0.035em]">
              {t("catalogue.title")}
            </h1>
          }
          cards={CATALOGUE.map((e) => ({
            id: e.id,
            topic: e.topic,
            node: <PracticalCard e={e} />,
          }))}
        />
      </div>
    </SiteFrame>
  );
}
