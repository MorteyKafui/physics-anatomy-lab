import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/landing";
import Link from "next/link";

import {
  firstTubeResonance,
  RESONANCE_TUBE_SETUP,
  SONOMETER_SETUP,
  SONOMETER_START,
  sonometerAt,
} from "./simulation-setups";
import { SIMULATIONS, SIMULATIONS_HREF, simulationHref, type SimulationEntry } from "./simulations";
import { SonometerSlot } from "./sonometer-slot";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

const REASONS = ["apparatus", "invisible", "hear", "unmarked"] as const;

/** A card's image size: each is a still of the simulation's Anatomy figure (public/simulations). */
const SIZE: Record<SimulationEntry["id"], [number, number]> = {
  "vibrating-string": [1448, 539],
  "resonance-tube": [805, 1095],
  "helmholtz-resonator": [924, 630],
};

/** A card's one line; the resonance tube's names where the air booms, from @pa/physics. */
function line(id: SimulationEntry["id"]) {
  if (id === "resonance-tube") {
    return t("landing.sim.resonance-tube.line", {
      length: (firstTubeResonance()! * 100).toFixed(1),
      fork: RESONANCE_TUBE_SETUP.fork,
    });
  }
  return t(`landing.sim.${id}.line` as MessageKey);
}

function Card({ sim }: { sim: SimulationEntry }) {
  const [width, height] = SIZE[sim.id];
  const body = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small still, below the fold */}
      <img
        src={`/simulations/${sim.id}.webp`}
        alt={t(`landing.sim.${sim.id}.alt` as MessageKey)}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="block aspect-[16/10] h-auto w-full min-[900px]:aspect-[4/3] bg-[var(--pa-ink-900)] object-contain"
      />
      <span className="flex flex-col gap-1 px-4 py-3.5">
        <span className="flex items-baseline justify-between gap-3">
          <b className="font-display text-[19px] font-bold">
            {t(`landing.sim.${sim.id}.title` as MessageKey)}
          </b>
          {!sim.live && (
            <span className="text-xs text-[var(--pa-text-muted)]">
              {t("landing.nav.comingNext")}
            </span>
          )}
        </span>
        <span className="text-sm text-[var(--pa-text-soft)]">{line(sim.id)}</span>
      </span>
    </>
  );
  const box = "flex h-full flex-col border border-[var(--pa-line)] bg-[var(--pa-ink-900)]";
  return sim.live ? (
    <Link
      prefetch={false}
      href={simulationHref(sim.id)}
      className={`${box} text-inherit no-underline hover:border-[var(--pa-line-strong)] ${focus}`}
    >
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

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
          height={539}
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
          className="w-full accent-[var(--pa-topic-waves)]"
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
 * simulations are worth opening, a live sonometer with one slider and its real note, and the three
 * simulations. Only built ones link (ADR 0049; AGENTS.md rule 2).
 */
export function SimulationsSection() {
  return (
    <section
      id="simulations"
      aria-labelledby="sims-h"
      className="scroll-mt-24 border-t border-[var(--pa-line)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--pa-topic-waves)_10%,transparent),transparent_60%)] [contain-intrinsic-size:auto_1200px] [content-visibility:auto]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12 px-4 py-[104px] sm:px-8">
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
                className={`inline-block bg-[var(--pa-topic-waves)] px-4 py-3 font-semibold text-[var(--pa-ink-950)] no-underline ${focus}`}
              >
                {t("landing.sims.open")}
              </Link>
            </div>
          </div>
          <SonometerSlot>
            <SonometerStill />
          </SonometerSlot>
        </div>
        <ul
          aria-label={t("landing.sims.cards")}
          className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[900px]:grid-cols-3"
        >
          {SIMULATIONS.map((sim) => (
            <li key={sim.id} className="min-w-0">
              <Card sim={sim} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
