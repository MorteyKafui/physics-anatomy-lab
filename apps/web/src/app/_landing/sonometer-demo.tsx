"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { SonometerFigure } from "./sonometer-figure";
import { SONOMETER_SETUP, SONOMETER_START, sonometerAt } from "./simulations";

/** The slider's step: the millimetre the sonometer's metre scale reads. */
const STEP_CM = 0.1;
/** A plucked steel wire rings for about this long, seconds. */
const RING = 1.6;
/** The few harmonics a plucked wire sounds, loudest first (amplitude ∝ 1/n). */
const HARMONICS = [1, 2, 3, 4];
/** Do not pluck more often than this while the slider moves, ms. */
const PLUCK_GAP = 140;

/**
 * Plucks the wire once at its fundamental, with a few harmonics, decaying as a steel wire does.
 * Web Audio only starts after a gesture, and this runs only from the slider's own input.
 */
function pluck(ctx: AudioContext, frequency: number) {
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, now);
  out.gain.exponentialRampToValueAtTime(0.22, now + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, now + RING);
  out.connect(ctx.destination);
  for (const n of HARMONICS) {
    const f = n * frequency;
    if (f > ctx.sampleRate / 2) break;
    const osc = ctx.createOscillator();
    const level = ctx.createGain();
    osc.frequency.value = f;
    // Higher harmonics die away sooner, so the note mellows as it rings.
    level.gain.setValueAtTime(1 / n, now);
    level.gain.exponentialRampToValueAtTime(0.0001, now + RING / n);
    osc.connect(level).connect(out);
    osc.start(now);
    osc.stop(now + RING);
  }
}

/**
 * The live sonometer in the landing page's Simulations section (LandingSimulations.dc.html): one
 * slider for the length between the bridges, f₁ and v from @pa/physics, and the note the wire
 * plays, sounded only once the visitor has touched the slider.
 */
export function SonometerDemo() {
  const [cm, setCm] = useState(Math.round(SONOMETER_START * 1000) / 10);
  const audio = useRef<AudioContext | null>(null);
  const last = useRef(0);
  const id = useId();
  const length = cm / 100;
  const r = sonometerAt(length);

  useEffect(() => () => void audio.current?.close(), []);

  const sound = useCallback((frequency: number) => {
    const now = performance.now();
    if (now - last.current < PLUCK_GAP) return;
    last.current = now;
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio.current ??= new Ctx();
    void audio.current.resume();
    pluck(audio.current, frequency);
  }, []);

  const [min, max] = SONOMETER_SETUP.reach.map((m) => Math.round(m * 1000) / 10) as [
    number,
    number,
  ];

  return (
    <figure className="m-0 flex min-w-0 flex-[1_1_560px] flex-col border border-[var(--pa-line)] bg-[var(--pa-ink-900)]">
      <div className="min-w-0">
        <SonometerFigure length={length} />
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
            const next = Number(e.target.value);
            setCm(next);
            const f = sonometerAt(next / 100)?.frequency;
            if (f) sound(f);
          }}
          className="w-full accent-[var(--pa-topic-waves)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]"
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
