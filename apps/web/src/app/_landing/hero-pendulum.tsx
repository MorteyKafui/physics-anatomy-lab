"use client";

import { PENDULUM_CARD_VIEWBOX, PendulumBench } from "@pa/apparatus";
import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { useEffect, useRef, useState } from "react";

import { stillPage } from "./use-lite";

/** A small swing, as the lab's first precaution asks (below about 10°), radians. */
const AMPLITUDE = (6 * Math.PI) / 180;
const CROP = PENDULUM_CARD_VIEWBOX;
const VIEW = `${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`;
/** The longest step the loop takes after a hidden tab or a slow frame, s. */
const LONGEST = 1 / 20;

/**
 * The hero bench's simple pendulum, drawn with the Anatomy kit (packages/apparatus, as the lab
 * draws it): the bob swings at the period the model gives for the length shown, and the
 * stopwatch counts the seconds it has been swinging. It moves only while on screen, never in
 * Lite mode or with reduced motion, where it hangs still at its rest point.
 */
export function HeroPendulum({ length, period }: { length: number; period: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el || stillPage()) return;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, LONGEST) : 0;
      last = now;
      setTime((s) => s + dt);
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(step);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const angle = time ? AMPLITUDE * Math.cos((2 * Math.PI * time) / period) : 0;
  return (
    <div ref={box} data-figure="paper" className="mx-auto w-full">
      <PendulumBench
        angle={angle}
        stopwatchSeconds={time}
        length={length}
        viewBox={VIEW}
        label={t("landing.bench.pendulum.figure")}
        className="pa-hero-pendulum"
      />
    </div>
  );
}
