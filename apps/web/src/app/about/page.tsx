import { t } from "@pa/i18n";
import "@pa/i18n/people";
import type { Metadata } from "next";
import Link from "next/link";

import { PluckedLink } from "../_landing/plucked-link";
import { team } from "../_people/people-files";
import { Empty, MUTED } from "../_people/people-page";
import { SiteFrame } from "../experiments/site-frame";
import { absolute } from "../site";

export const metadata: Metadata = {
  title: `${t("people.about.title")} · Physics Anatomy`,
  description: t("people.about.description"),
  alternates: { canonical: absolute("/about") },
};

const WRAP = "mx-auto max-w-[1280px] px-4 sm:px-8";
const HEADING = "m-0 text-balance font-display font-extrabold tracking-[-0.03em]";
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/** How the lab is built. Each is a rule the project keeps (AGENTS.md, ADR 0050). */
const HOW = ["physics", "mistakes", "yours"] as const;

/** "https://www.example.org/en" as a person says it: example.org. */
const spoken = (site: string) => new URL(site).hostname.replace(/^www\./, "");

/** A portrait: small and round, as on the board (People.dc.html). */
const PORTRAIT = "block size-44 rounded-full bg-[var(--pa-paper-line)] sm:size-52";

/** Where a photo will go: a plain figure, the size of a portrait. */
function PhotoPlaceholder({ label }: { label: string }) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 90 810 810"
      className={`${PORTRAIT} text-[var(--pa-on-paper-muted)]`}
    >
      <g fill="currentColor" opacity="0.28">
        <circle cx="405" cy="410" r="150" />
        <path d="M95 900C95 710 230 610 405 610s310 100 310 290Z" />
      </g>
    </svg>
  );
}

/** The team (people pages brief, decision 3): only people who have agreed to be listed. */
export default function AboutPage() {
  const people = team();
  return (
    <SiteFrame current="page" area="about">
      <div className={`${WRAP} pb-12 pt-16 text-center sm:pb-16 sm:pt-24`}>
        <h1 className={`${HEADING} text-[clamp(52px,8vw,96px)] leading-[0.95]`}>
          {t("people.about.title")}
          <span aria-hidden="true" className="pa-bob" />
        </h1>
      </div>

      <div className={`${WRAP} pb-20 sm:pb-28`}>
        {people.length === 0 ? (
          <Empty title={t("people.about.empty")} about={t("people.about.empty.about")} />
        ) : (
          <ul className="m-0 grid list-none gap-x-8 gap-y-16 p-0 md:grid-cols-2 lg:gap-x-16">
            {people.map((p) => (
              <li key={p.name} className="flex flex-col items-center gap-6 text-center">
                {p.photo ? (
                  // Cut out, so every portrait stands on the same background.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.photo}
                    alt={t("people.about.photo", { name: p.name })}
                    width={810}
                    height={1080}
                    className={`${PORTRAIT} object-cover object-[50%_33%]`}
                  />
                ) : (
                  <PhotoPlaceholder label={t("people.about.photo.none", { name: p.name })} />
                )}
                <div className="flex flex-col gap-1.5">
                  <h2 className={`${HEADING} text-[clamp(30px,3.4vw,44px)] leading-[1.05]`}>
                    {p.name}
                  </h2>
                  <p className="m-0 text-lg font-medium">{p.role}</p>
                </div>
                {p.bio ? (
                  <p
                    className={`m-0 max-w-[36em] text-pretty text-[17px] leading-relaxed ${MUTED}`}
                  >
                    {p.bio}
                  </p>
                ) : null}
                {p.site ? (
                  // The header's plucked line on hover, in the accent.
                  <PluckedLink
                    href={p.site}
                    className={`relative px-3 py-2 font-medium text-[var(--pa-on-paper)] no-underline [&_path]:stroke-[var(--pa-accent)]! ${FOCUS}`}
                  >
                    {t("people.about.site", { site: spoken(p.site) })}
                  </PluckedLink>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <section aria-labelledby="how" className="bg-[var(--pa-ink-950)] text-[var(--pa-text)]">
        <div className={`${WRAP} grid gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-[2fr_3fr]`}>
          <h2 id="how" className={`${HEADING} text-[clamp(38px,5vw,64px)] leading-[0.95]`}>
            {t("people.about.how")}
          </h2>
          <dl className="m-0 flex flex-col gap-10">
            {HOW.map((id) => (
              <div key={id} className="flex flex-col gap-2">
                <dt className="text-balance font-display text-2xl font-bold">
                  {t(`people.about.${id}`)}
                </dt>
                <dd className="m-0 max-w-[36em] text-pretty text-[17px] leading-relaxed text-[var(--pa-text-soft)]">
                  {t(`people.about.${id}.about`)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="help">
        <div
          className={`${WRAP} flex flex-wrap items-end justify-between gap-x-16 gap-y-8 py-20 sm:py-28`}
        >
          <div className="flex flex-col gap-4">
            <h2 id="help" className={`${HEADING} text-[clamp(38px,5vw,64px)] leading-[0.95]`}>
              {t("people.about.help")}
            </h2>
            <p className={`m-0 max-w-[30em] text-pretty text-lg ${MUTED}`}>
              {t("people.about.help.about")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              prefetch={false}
              href="/contribute"
              className={`pa-rise bg-[var(--pa-accent)] px-[26px] py-4 text-[17px] font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-on-paper)] [--pa-rise-text:var(--pa-paper)] ${FOCUS}`}
            >
              {t("people.about.help.link")}
            </Link>
            <Link
              prefetch={false}
              href="/experiments"
              className={`pa-rise border border-[var(--pa-on-paper)] px-6 py-[15px] text-[17px] font-medium text-[var(--pa-on-paper)] no-underline [--pa-rise-fill:var(--pa-topic-waves)] [--pa-rise-text:var(--pa-ink-950)] ${FOCUS}`}
            >
              {t("people.about.start")}
            </Link>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
