"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";

const Still = () => (
  // eslint-disable-next-line @next/next/no-img-element -- the figure's still, until the live one loads
  <img
    src="/simulations/vibrating-string.webp"
    alt={t("landing.sim.vibrating-string.alt")}
    width={1448}
    height={539}
    loading="lazy"
    decoding="async"
    className="block h-auto w-full bg-[var(--pa-ink-900)]"
  />
);

const Live = dynamic(() => import("./sonometer-live"), { ssr: false, loading: Still });

/**
 * The sonometer drawn with the Anatomy kit. The page first shows a still of the figure; the live
 * figure (a large module) loads only once the section is within a screen of the viewport, so it
 * never competes with the hero.
 */
export function SonometerFigure(props: ComponentProps<typeof Live>) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          seen.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return <div ref={box}>{near ? <Live {...props} /> : <Still />}</div>;
}
