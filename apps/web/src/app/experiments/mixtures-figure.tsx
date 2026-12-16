"use client";

import { lazy, Suspense, useSyncExternalStore, type ComponentProps } from "react";

const never = () => () => {};

// Loaded only when a page draws it: the landing page imports the catalogue for its topic menu,
// and must not download the figure with it (e2e performance.spec.ts, the shell's budget).
const MixturesDrawing = lazy(() =>
  import("../lab/mixtures/drawing").then((m) => ({ default: m.MixturesDrawing })),
);

/**
 * The mixtures bench's Anatomy figure on a public page, drawn in the browser once the page has
 * loaded: the figure is large, so it travels once in the shared script the lab uses, not again in
 * every page's HTML (e2e performance.spec.ts, the offline pack's budget).
 */
export function MixturesCardFigure(props: ComponentProps<typeof MixturesDrawing>) {
  const shown = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return shown ? (
    <Suspense fallback={null}>
      <MixturesDrawing {...props} />
    </Suspense>
  ) : null;
}
