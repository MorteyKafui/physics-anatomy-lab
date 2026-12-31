import { PENDULUM_APART_VIEWBOX } from "@pa/apparatus";
import { EXAM_PARTS } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/exam";
import "@pa/i18n/landing";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

import { Anatomy } from "./_landing/anatomy";
import { Bento } from "./_landing/bento";
import { bentoData } from "./_landing/cards-data";
import { CoachDemo } from "./_landing/coach-demo";
import { ExamHour } from "./_landing/exam-hour";
import { LandingHeader } from "./_landing/header";
import { HeroStage } from "./_landing/hero-stage";
import "./_landing/landing.css";
import { PlayWhenSeen } from "./_landing/play-when-seen";
import { SIMULATIONS_HREF } from "./_landing/simulations";
import { SimulationsSection } from "./_landing/simulations-section";
import { SiteFooter } from "./_landing/site-footer";
import { TimeIt } from "./_landing/time-it";
import { topicMenu } from "./experiments/catalogue";
import { pageMetadata, site, StructuredData } from "./seo";

export const metadata: Metadata = pageMetadata({
  title: t("seo.home.title"),
  description: t("seo.home.description"),
  path: "/",
  whole: true,
});

// Links here never prefetch: the lab is the biggest download on the site, and a visitor on a
// low-cost phone pays for it only if they choose to go (Lite mode; brief, decision 9).
/**
 * The pendulum taken apart: the whole drawing, bench legs to the floor with no fade, and room
 * above it for the parts that rise (read on the server, so the figure's drawing stays out of the
 * page).
 */
const APART_VIEW = [
  PENDULUM_APART_VIEWBOX.x,
  PENDULUM_APART_VIEWBOX.y,
  PENDULUM_APART_VIEWBOX.width,
  PENDULUM_APART_VIEWBOX.height,
].join(" ");

/** The hour's parts, with their minutes: the lab's own split, named as the exam names them. */
const HOUR = EXAM_PARTS.map((p) => ({
  ...p,
  name: t(`exam.hour.${p.id}` as MessageKey),
  about: t(`landing.exam.part.${p.id}` as MessageKey),
}));

const H2 =
  "m-0 text-balance font-display text-[clamp(38px,5vw,64px)] font-extrabold leading-[0.95] tracking-[-0.03em]";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/**
 * The landing page (design/mockups/redesign/home.html, ADR 0062, on Landing.dc.html;
 * docs/content/redesign-brief.md). Open to anyone: no account links (ADR 0047). It never says how
 * many experiments or simulations there are: more are added.
 */
export default function Home() {
  return (
    <>
      <StructuredData data={site()} />
      <div className="bg-[var(--pa-ink-950)] text-[var(--pa-text)]">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-[var(--pa-text)] focus:px-4 focus:py-2 focus:text-[var(--pa-ink-950)]"
        >
          {t("landing.skip")}
        </a>
        <LandingHeader
          links={[
            { href: "/experiments", label: t("landing.nav.practicals") },
            { href: SIMULATIONS_HREF, label: t("landing.nav.simulations") },
            { href: "/exam", label: t("landing.nav.exam") },
            { href: "/about", label: t("landing.nav.about") },
          ]}
          topics={topicMenu()}
        />
        <main id="content">
          <HeroStage>
            <h1
              className="pa-hero-in m-0 text-balance font-display text-[clamp(52px,8vw,120px)] font-extrabold leading-[0.9] tracking-[-0.04em]"
              style={{ "--pa-delay": "80ms" } as CSSProperties}
            >
              {t("landing.hero.title")}
              <span aria-hidden="true" className="pa-bob" />
            </h1>
            <div
              className="pa-hero-in flex flex-wrap justify-center gap-3 pt-2"
              style={{ "--pa-delay": "260ms" } as CSSProperties}
            >
              <Link
                prefetch={false}
                href="/experiments"
                className={`pa-rise bg-[var(--pa-accent)] px-[26px] py-4 text-[17px] font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-fg)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
              >
                {t("landing.hero.practicals")}
              </Link>
              <Link
                prefetch={false}
                href={SIMULATIONS_HREF}
                className={`pa-rise border border-[var(--pa-dash-quiet)] bg-[color-mix(in_srgb,var(--pa-ink-950)_85%,transparent)] px-6 py-[15px] text-[17px] font-medium text-[var(--pa-text)] no-underline [--pa-rise-fill:var(--pa-topic-waves)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
              >
                {t("landing.hero.explore")}
              </Link>
            </div>
          </HeroStage>

          <section
            id="time"
            aria-label={t("landing.timeIt.label")}
            className="border-t border-[var(--pa-ink-800)] bg-[var(--pa-ink-900)] [contain-intrinsic-size:auto_1290px] lg:[contain-intrinsic-size:auto_953px] [content-visibility:auto]"
          >
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-14 px-4 py-[104px] sm:px-8">
              <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
                <h2 className={H2}>{t("landing.timeIt.title")}</h2>
                <p className="m-0 max-w-[30em] text-lg text-[var(--pa-text-soft)]">
                  {t("landing.timeIt.what")}
                </p>
                <p className="m-0 max-w-[30em] text-lg text-[var(--pa-text-soft)]">
                  {t("landing.timeIt.lede")}
                </p>
                <p className="m-0 max-w-[34em] text-[15px] text-[var(--pa-text-muted)]">
                  {t("landing.timeIt.wassce")}
                </p>
                {/* On a phone the button comes after the bench, which it opens. */}
                <Link
                  prefetch={false}
                  href="/lab/simple-pendulum"
                  className={`pa-rise self-start max-[700px]:hidden bg-[var(--pa-accent)] px-[26px] py-4 text-[17px] font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-fg)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
                >
                  {t("landing.timeIt.open")}
                </Link>
              </div>
              <TimeIt />
              <Link
                prefetch={false}
                href="/lab/simple-pendulum"
                className={`pa-rise -mt-8 w-full text-center min-[701px]:hidden bg-[var(--pa-accent)] px-[26px] py-4 text-[17px] font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-fg)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
              >
                {t("landing.timeIt.open")}
              </Link>
            </div>
          </section>

          <section
            id="anatomy"
            aria-label={t("landing.anatomy.label")}
            className="bg-[var(--pa-paper)] text-[var(--pa-on-paper)] [contain-intrinsic-size:auto_1000px] lg:[contain-intrinsic-size:auto_1330px] [content-visibility:auto]"
          >
            <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-[104px] sm:px-8">
              <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
                <h2 className={`${H2} max-w-[11em] text-[clamp(38px,5vw,68px)]`}>
                  {t("landing.anatomy.title")}
                </h2>
                <p className="m-0 max-w-[26em] text-lg text-[var(--pa-on-paper-muted)]">
                  {t("landing.anatomy.lede")}
                </p>
              </div>
              <Anatomy viewBox={APART_VIEW} />
            </div>
          </section>

          <section
            id="coach"
            aria-label={t("landing.coach.label")}
            className="bg-[var(--pa-paper-2)] text-[var(--pa-on-paper)] [contain-intrinsic-size:auto_1056px] lg:[contain-intrinsic-size:auto_654px] [content-visibility:auto]"
          >
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-14 px-4 py-[104px] sm:px-8">
              <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
                <h2 className={H2}>{t("landing.coach.title")}</h2>
                <p className="m-0 text-lg text-[var(--pa-on-paper-muted)]">
                  {t("landing.coach.lede")}
                </p>
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                  {(["voice", "levels"] as const).map((c) => (
                    <li
                      key={c}
                      className="border border-[var(--pa-paper-line)] bg-white px-3.5 py-2 text-sm"
                    >
                      {t(`landing.coach.chip.${c}`)}
                    </li>
                  ))}
                </ul>
              </div>
              <PlayWhenSeen className="flex min-w-0 flex-[1_1_600px]">
                <CoachDemo />
              </PlayWhenSeen>
            </div>
          </section>

          <section
            id="exam"
            aria-label={t("landing.exam.label")}
            className="bg-[var(--pa-paper)] text-[var(--pa-on-paper)] [contain-intrinsic-size:auto_1560px] lg:[contain-intrinsic-size:auto_1082px] [content-visibility:auto]"
          >
            <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-[104px] sm:px-8">
              <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
                <h2 className={`${H2} max-w-[10em]`}>{t("landing.exam.title")}</h2>
                <p className="m-0 max-w-[27em] text-lg text-[var(--pa-on-paper-muted)]">
                  {t("landing.exam.lede")}
                </p>
              </div>
              <ExamHour parts={HOUR} />
            </div>
          </section>

          <SimulationsSection />

          <section
            id="features"
            aria-label={t("landing.bento.label")}
            className="bg-[var(--pa-ink-950)] [contain-intrinsic-size:auto_3070px] lg:[contain-intrinsic-size:auto_1800px] [content-visibility:auto]"
          >
            <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-[104px] max-[900px]:gap-7 max-[900px]:py-[72px] sm:px-8">
              <h2 className={`${H2} max-w-[14em]`}>{t("landing.bento.title")}</h2>
              <Bento data={bentoData()} />
            </div>
          </section>

          <section
            aria-label={t("landing.close.label")}
            className="bg-[var(--pa-paper)] text-[var(--pa-on-paper)]"
          >
            <div className="mx-auto flex max-w-[980px] flex-col items-center gap-6 px-4 py-[104px] text-center sm:px-8">
              <h2 className={H2}>
                {t("landing.close.title")}
                <span aria-hidden="true" className="pa-bob" />
              </h2>
              <p className="m-0 max-w-[30em] text-balance text-lg text-[var(--pa-on-paper-muted)]">
                {t("landing.close.lede")}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  prefetch={false}
                  href="/experiments"
                  className={`pa-rise bg-[var(--pa-accent)] px-[26px] py-4 text-[17px] font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-on-paper)] [--pa-rise-text:var(--pa-paper)] ${focus}`}
                >
                  {t("landing.hero.practicals")}
                </Link>
                <Link
                  prefetch={false}
                  href={SIMULATIONS_HREF}
                  className={`pa-rise border border-[var(--pa-on-paper)] px-6 py-[15px] text-[17px] font-medium text-[var(--pa-on-paper)] no-underline [--pa-rise-fill:var(--pa-topic-waves)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
                >
                  {t("landing.hero.explore")}
                </Link>
              </div>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
