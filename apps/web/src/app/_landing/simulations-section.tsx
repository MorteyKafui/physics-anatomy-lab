import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import Link from "next/link";

import { SONOMETER_SETUP, SONOMETER_START, sonometerAt } from "./simulation-setups";
import { SIMULATIONS_HREF } from "./simulations";
import { SonometerSlot } from "./sonometer-slot";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

const REASONS = ["apparatus", "invisible", "hear", "unmarked"] as const;

/**
 * The sonometer as the page first shows it, rendered on the server: a still of the Anatomy figure
 * and the readout at its starting length, from @pa/physics. The live demo takes its place, at the
 * same size, once the section nears the screen (SonometerSlot); with JavaScript off this is what
 * reads, and its slider stays disabled.
 */
function SonometerStill() {
  const cm = Math.round(SONOMETER_START * 1000) / 10;
  const r = sonometerAt(SONOMETER_START);
  const [min, max] = SONOMETER_SETUP.reach.map((m) => Math.round(m * 1000) / 10) as [
    number,
    number,
  ];
  return (
    <figure className="m-0 flex min-w-0 flex-[1_1_560px] flex-col border border-[var(--pa-line)] bg-[var(--pa-ink-900)]">
      <div className="min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- the figure's still, until the live demo loads */}
        <img
          src="/simulations/vibrating-string.webp"
          alt={t("landing.sim.vibrating-string.alt")}
          width={1448}
          height={587}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full bg-[var(--pa-ink-900)]"
        />
      </div>
      <figcaption className="flex flex-col gap-2 border-t border-[var(--pa-line)] px-3.5 py-3">
        <span className="flex justify-between gap-3 text-sm text-[var(--pa-text-soft)]">
          <label htmlFor="pa-sonometer-length">{t("landing.sims.length")}</label>
          <output htmlFor="pa-sonometer-length" className="font-mono text-[var(--pa-text)]">
            {t("landing.sims.lengthValue", { length: cm.toFixed(1) })}
          </output>
        </span>
        <input
          id="pa-sonometer-length"
          type="range"
          min={min}
          max={max}
          step={0.1}
          defaultValue={cm}
          disabled
          aria-valuetext={t("landing.sims.lengthValue", { length: cm.toFixed(1) })}
          className="h-6 w-full max-[1023px]:h-11 accent-[var(--pa-topic-waves)]"
        />
        <span className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px]">
          <span className="text-[var(--pa-text-muted)]">{t("landing.sims.soundHint")}</span>
          {r && (
            <span className="font-mono text-[var(--pa-text)]" data-readout="">
              {t("landing.sims.readout", {
                frequency: r.frequency.toFixed(1),
                speed: r.speed.toFixed(1),
              })}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * "Or just play with the physics" (LandingSimulations.dc.html), after the coach: why the
 * simulations are worth opening and a live sonometer with one slider and its real note. The list of
 * simulations is on the Simulations page (Mortey, 10 December 2026: not on the landing).
 */
export function SimulationsSection() {
  return (
    <section
      id="simulations"
      aria-labelledby="sims-h"
      className="scroll-mt-24 border-t border-[var(--pa-line)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--pa-topic-waves)_10%,transparent),transparent_60%)] [contain-intrinsic-size:auto_1250px] lg:[contain-intrinsic-size:auto_834px] [content-visibility:auto]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col px-4 py-[104px] sm:px-8">
        <div className="flex flex-wrap items-center gap-14">
          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-[18px]">
            <span className="flex items-center gap-2 text-sm text-[color-mix(in_srgb,var(--pa-topic-waves)_55%,var(--pa-text))]">
              <span aria-hidden="true" className="size-[9px] bg-[var(--pa-topic-waves)]" />
              {t("landing.sims.eyebrow")}
            </span>
            <h2
              id="sims-h"
              className="m-0 max-w-[9em] text-balance font-display text-[clamp(36px,4.6vw,60px)] font-extrabold leading-[0.98] tracking-[-0.03em]"
            >
              {t("landing.sims.title")}
            </h2>
            <p className="m-0 max-w-[520px] text-lg text-[var(--pa-text-soft)]">
              {t("landing.sims.lede")}
            </p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {REASONS.map((r) => (
                <li key={r} className="flex gap-3 max-[520px]:flex-col max-[520px]:gap-0.5">
                  <b className="w-[150px] flex-none font-semibold">
                    {t(`landing.sims.reason.${r}.title`)}
                  </b>
                  <span className="text-[var(--pa-text-soft)]">
                    {t(`landing.sims.reason.${r}.body`)}
                  </span>
                </li>
              ))}
            </ul>
            <div>
              <Link
                prefetch={false}
                href={SIMULATIONS_HREF}
                className={`pa-rise inline-block bg-[var(--pa-topic-waves)] px-4 py-3 font-semibold text-[var(--pa-ink-950)] no-underline [--pa-rise-fill:var(--pa-fg)] [--pa-rise-text:var(--pa-ink-950)] ${focus}`}
              >
                {t("landing.sims.open")}
              </Link>
            </div>
          </div>
          <SonometerSlot>
            <SonometerStill />
          </SonometerSlot>
        </div>
      </div>
    </section>
  );
}
