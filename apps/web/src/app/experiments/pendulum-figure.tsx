"use client";

import { PendulumBench, type PendulumBenchProps } from "@pa/apparatus";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * The pendulum's Anatomy figure on a public page, drawn in the browser once the page has loaded:
 * the figure is large, so it travels once in the shared script the lab uses, not again in every
 * page's HTML and server payload (e2e performance.spec.ts, the offline pack's budget).
 */
export function PendulumFigure(props: PendulumBenchProps) {
  // False on the server and in the first render, true in the browser after it.
  const shown = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return shown ? <PendulumBench {...props} /> : null;
}
