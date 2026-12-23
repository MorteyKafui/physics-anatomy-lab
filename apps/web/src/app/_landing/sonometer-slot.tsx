"use client";

import { lazy, Suspense, type ReactNode } from "react";

import { useNear } from "./use-near";

// The live demo, its physics, figure and sound: none of it is part of the page's first download
// (the app shell's 200 KB budget, e2e performance.spec.ts). It is fetched once the section comes
// within a screen of view.
const SonometerDemo = lazy(() =>
  import("./sonometer-demo").then((m) => ({ default: m.SonometerDemo })),
);

/**
 * Holds the server-rendered still of the landing's sonometer (children) until the section nears
 * the screen, then swaps in the live demo, which keeps the same size, so nothing shifts.
 */
export function SonometerSlot({ children }: { children: ReactNode }) {
  const { box, near } = useNear();
  return (
    <div ref={box} className="flex min-w-0 flex-[1_1_560px]">
      {near ? (
        <Suspense fallback={children}>
          <SonometerDemo />
        </Suspense>
      ) : (
        children
      )}
    </div>
  );
}
