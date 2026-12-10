"use client";

import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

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
