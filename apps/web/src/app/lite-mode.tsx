"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { foundSlow, isSlow, liteOn, watchLite } from "./lite";

const WATCH_MS = 5000;

export const useLite = () => useSyncExternalStore(watchLite, liteOn, () => false);

/**
 * Turns Lite mode on for the whole page (`data-lite` on <html>, which packages/ui styles read), and
 * times the first five seconds of a bench to see whether the device needs it.
 */
export function LiteMode() {
  const lite = useLite();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-lite", lite);
  }, [lite]);

  const bench = /^\/(lab|simulations)\/./.test(usePathname());
  const watching = bench && !lite;
  useEffect(() => {
    if (!watching) return;
    const gaps: number[] = [];
    const start = performance.now();
    let last = start;
    let frame = requestAnimationFrame(function tick(now) {
      gaps.push(now - last);
      last = now;
      if (now - start < WATCH_MS) frame = requestAnimationFrame(tick);
      else if (isSlow(gaps)) foundSlow();
    });
    return () => cancelAnimationFrame(frame);
  }, [watching]);
  return null;
}
