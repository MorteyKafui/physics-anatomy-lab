import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/landing";
import "@pa/i18n/simulations";
import type { Metadata } from "next";

import { SiteFrame } from "../experiments/site-frame";
import { absolute } from "../site";
import { CARDS, type Card } from "./catalogue";
import { TopicFilter } from "./topic-filter";
import { WarmLink } from "../warm-link";

export const metadata: Metadata = {
  title: `${t("page.title")} · Physics Anatomy`,
  description: t("page.lede"),
  alternates: { canonical: absolute("/simulations") },
};

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/**
 * One simulation's card, kept simple: its picture, its title and a line on what it shows. A built
 * simulation's whole card opens it (the title's link stretches over it); one still to come says so.
 */
function SimulationCard({ card }: { card: Card }) {
  const heading = `simulation-${card.id}`;
  return (
    <article
      aria-labelledby={heading}
      data-simulation={card.id}
      className={`group relative flex h-full min-w-0 flex-col bg-white ${card.href ? "" : ""}`}
    >
      <div
        className="relative overflow-hidden px-3 pb-3 pt-11"
        style={{ background: `color-mix(in srgb, var(--pa-topic-${card.topic}) 14%, white)` }}
      >
        <span className="absolute left-3.5 top-3 flex items-center gap-[7px] text-[13px] text-[var(--pa-on-paper)]">
          <span className="size-[9px]" style={{ background: `var(--pa-topic-${card.topic})` }} />
          {t(`page.topic.${card.topic}` as MessageKey)}
        </span>
        {!card.href && (
          <span className="absolute right-3 top-2.5 border border-[var(--pa-paper-line)] bg-white px-2 py-[3px] text-xs font-medium text-[var(--pa-on-paper-muted)]">
            {t("page.next")}
          </span>
        )}
        {/* A still frame of the figure, drawn from the model (packages/apparatus/scripts/card-svg.mjs).
            An SVG, which next/image would pass through unchanged. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.picture}
          alt={t(`page.card.${card.id}.figure` as MessageKey)}
          width={400}
          height={300}
          // The page opens on these: asked for at once, not after the scripts have run.
          fetchPriority="high"
          decoding="async"
          className="block aspect-[4/3] h-auto w-full bg-[var(--pa-paper)] object-contain transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.04] group-focus-within:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-within:scale-100"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 px-[18px] pb-5 pt-[18px]">
        <h2
          id={heading}
          className="m-0 font-display text-[21px] font-bold leading-[1.15] tracking-[-0.015em]"
        >
          {card.href ? (
            <WarmLink
              href={card.href}
              className={`text-[var(--pa-on-paper)] no-underline after:absolute after:inset-0 bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:bg-[length:100%_2px] group-focus-within:bg-[length:100%_2px] motion-reduce:transition-none ${focus}`}
            >
              {t(`sim.name.${card.id}` as MessageKey)}
            </WarmLink>
          ) : (
            t(`sim.name.${card.id}` as MessageKey)
          )}
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[var(--pa-on-paper-muted)]">
          {t(`page.card.${card.id}.text` as MessageKey)}
        </p>
      </div>
    </article>
  );
}

/** The Simulations page (design/mockups/Simulations.dc.html): every simulation, by topic. */
export default function SimulationsPage() {
  return (
    <SiteFrame current="page" area="simulations">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-8 pb-[104px] pt-[72px] max-[520px]:px-4 max-[520px]:pt-12">
        <TopicFilter
          intro={
            // The heading alone, as on the Practicals page (Mortey, 10 December 2026); the
            // sentence that stood under it is the page's description for search engines.
            <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] font-extrabold leading-[0.92] tracking-[-0.035em]">
              {t("page.title")}
            </h1>
          }
          cards={CARDS.map((card) => ({
            id: card.id,
            topic: card.topic,
            node: <SimulationCard card={card} />,
          }))}
        />
      </div>
    </SiteFrame>
  );
}
