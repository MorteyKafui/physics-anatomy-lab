"use client";

import type { PendulumBenchProps } from "@pa/apparatus";
import { lazy, Suspense, useSyncExternalStore } from "react";

const never = () => () => {};

// Loaded only when a page draws it: the landing page imports the catalogue for its topic menu,
// and must not download the figure with it (e2e performance.spec.ts, the shell's budget).
const PendulumBench = lazy(() =>
  import("@pa/apparatus/pendulum-bench").then((m) => ({ default: m.PendulumBench })),
);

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
  return shown ? (
    <Suspense fallback={null}>
      <PendulumBench {...props} />
    </Suspense>
  ) : null;
}
