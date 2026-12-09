import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/landing";
import "@pa/i18n/simulations";
import type { Metadata } from "next";
import Link from "next/link";

import { SiteFrame } from "../experiments/site-frame";
import { absolute } from "../site";
import { CARDS, type Card } from "./catalogue";
import { TopicFilter } from "./topic-filter";

export const metadata: Metadata = {
  title: `${t("page.title")} · Physics Anatomy`,
  description: t("page.lede"),
  alternates: { canonical: absolute("/simulations") },
};

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/** One simulation's card: its figure on its topic's pastel ground, its reading, aim and what you change. */
function SimulationCard({ card }: { card: Card }) {
  const heading = `simulation-${card.id}`;
  return (
    <article
      aria-labelledby={heading}
      data-simulation={card.id}
      className="flex h-full min-w-0 flex-col bg-white"
    >
      <div
        className="relative px-3 pb-3 pt-11"
        style={{ background: `color-mix(in srgb, var(--pa-topic-${card.topic}) 14%, white)` }}
      >
        <span className="absolute left-3.5 top-3 flex items-center gap-[7px] text-[13px] text-[var(--pa-on-paper)]">
          <span className="size-[9px]" style={{ background: `var(--pa-topic-${card.topic})` }} />
          {t("page.topic.waves")}
        </span>
        <span
          data-badge
          className="absolute right-3 top-2.5 border border-[var(--pa-paper-line)] bg-white px-2 py-[3px] font-mono text-xs font-medium text-[var(--pa-on-paper)]"
        >
          {card.badge}
        </span>
        {/* A still frame of the figure, drawn from the model (packages/apparatus/scripts/card-svg.mjs).
            An SVG, which next/image would pass through unchanged. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.picture}
          alt={t(`page.card.${card.id}.figure` as MessageKey)}
          width={400}
          height={300}
          loading="lazy"
          decoding="async"
          className="block aspect-[4/3] h-auto w-full bg-[var(--pa-paper)] object-contain"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-[18px] pb-5 pt-[18px]">
        <h2
          id={heading}
          className="m-0 font-display text-[21px] font-bold leading-[1.15] tracking-[-0.015em]"
        >
          {t(`landing.sim.${card.id}.title` as MessageKey)}
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[var(--pa-on-paper-muted)]">
          {t(`page.card.${card.id}.text` as MessageKey)}
        </p>
        <p className="m-0 text-[13px] leading-[1.45] text-[var(--pa-on-paper-muted)]">
          <b className="font-semibold text-[var(--pa-on-paper)]">{t("page.change")}</b>{" "}
          {t(`page.card.${card.id}.change` as MessageKey)}
        </p>
        <div className="mt-auto pt-2">
          {card.href ? (
            <Link
              prefetch={false}
              href={card.href}
              className={`inline-block bg-[var(--pa-on-paper)] px-4 py-[11px] text-[15px] font-semibold text-[var(--pa-paper)] no-underline ${focus}`}
            >
              {t("page.open")}
            </Link>
          ) : (
            <span className="flex flex-col gap-1">
              <span className="inline-block self-start border border-[var(--pa-paper-line)] px-4 py-[10px] text-[15px] font-semibold text-[var(--pa-on-paper-muted)]">
                {t("page.next")}
              </span>
              <span className="text-[13px] text-[var(--pa-on-paper-muted)]">
                {t("page.nextNote")}
              </span>
            </span>
          )}
        </div>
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
            <div className="flex max-w-[640px] flex-col gap-3.5">
              <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] font-extrabold leading-[0.92] tracking-[-0.035em]">
                {t("page.title")}
              </h1>
              <p className="m-0 text-[19px] text-[var(--pa-on-paper-muted)]">{t("page.lede")}</p>
            </div>
          }
          cards={CARDS.map((card) => ({
            id: card.id,
            topic: card.topic,
            node: <SimulationCard card={card} />,
          }))}
        />
        <section
          aria-label={`${t("page.explore.title")}, ${t("page.perform.title")}`}
          className="grid grid-cols-2 gap-7 border-t border-[var(--pa-paper-line)] pt-8 max-[820px]:grid-cols-1"
        >
          <div>
            <h2 className="m-0 mb-2 font-display text-[26px] font-bold leading-[1.15]">
              {t("page.explore.title")}
            </h2>
            <p className="m-0 text-[var(--pa-on-paper-muted)]">{t("page.explore.text")}</p>
          </div>
          <div>
            <h2 className="m-0 mb-2 font-display text-[26px] font-bold leading-[1.15]">
              {t("page.perform.title")}
            </h2>
            <p className="m-0 text-[var(--pa-on-paper-muted)]">
              {t("page.perform.text")}{" "}
              <Link
                prefetch={false}
                href="/experiments"
                className={`text-[var(--pa-on-paper)] underline underline-offset-4 ${focus}`}
              >
                {t("page.perform.link")}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
