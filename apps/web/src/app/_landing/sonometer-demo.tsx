"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { useId, useRef, useState, useSyncExternalStore } from "react";

import { SonometerFigure } from "./sonometer-figure";
import { SONOMETER_MU, SONOMETER_SETUP, SONOMETER_START, sonometerAt } from "./simulation-setups";
import { stillPage } from "./use-lite";

/** The slider's step: the millimetre the sonometer's metre scale reads. */
const STEP_CM = 0.1;
/** Do not pluck more often than this while the slider moves, ms. */
const PLUCK_GAP = 140;
const STILL = "(prefers-reduced-motion: reduce)";
const watchStill = (changed: () => void) => {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/**
 * The live sonometer in the landing page's Simulations section (LandingSimulations.dc.html): one
 * slider for the length between the bridges, f₁ and v from @pa/physics, and the note the wire
 * plays, sounded only once the visitor has touched the slider.
 */
export function SonometerDemo() {
  const [cm, setCm] = useState(Math.round(SONOMETER_START * 1000) / 10);
  const [plucks, setPlucks] = useState(0);
  const last = useRef(0);
  const id = useId();
  const length = cm / 100;
  const r = sonometerAt(length);
  // Reduced motion and Lite mode draw one still frame; the slider and the readout still work.
  const still = useSyncExternalStore(watchStill, stillPage, () => true);

  const pluck = () => {
    const now = performance.now();
    if (now - last.current < PLUCK_GAP) return;
    last.current = now;
    setPlucks((n) => n + 1);
  };

  const [min, max] = SONOMETER_SETUP.reach.map((m) => Math.round(m * 1000) / 10) as [
    number,
    number,
  ];

  return (
    <figure className="m-0 flex min-w-0 flex-[1_1_560px] flex-col border border-[var(--pa-line)] bg-[var(--pa-ink-900)]">
      <div className="min-w-0">
        <SonometerFigure
          length={length}
          load={SONOMETER_SETUP.load}
          mu={SONOMETER_MU}
          frequency={r?.frequency ?? 0}
          plucks={plucks}
          still={still}
          label={t("landing.sims.figure")}
          onLength={(l) => setCm(Math.round(l * 1000) / 10)}
        />
      </div>
      <figcaption className="flex flex-col gap-2 border-t border-[var(--pa-line)] px-3.5 py-3">
        <span className="flex justify-between gap-3 text-sm text-[var(--pa-text-soft)]">
          <label htmlFor={id}>{t("landing.sims.length")}</label>
          <output htmlFor={id} className="font-mono text-[var(--pa-text)]">
            {t("landing.sims.lengthValue", { length: cm.toFixed(1) })}
          </output>
        </span>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={STEP_CM}
          value={cm}
          aria-valuetext={t("landing.sims.lengthValue", { length: cm.toFixed(1) })}
          onChange={(e) => {
            setCm(Number(e.target.value));
            pluck();
          }}
          className="h-6 w-full max-[1023px]:h-11 accent-[var(--pa-topic-waves)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]"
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
