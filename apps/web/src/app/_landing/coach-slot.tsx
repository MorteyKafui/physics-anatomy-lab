"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";

import type { CoachStageData } from "./coach-stage";

// The coach demo and the stageshow kit it is drawn with: not part of the page's first download
// (the app shell's 200 KB budget, e2e performance.spec.ts). Fetched once the section comes within
// a screen of view.
const CoachStage = lazy(() => import("./coach-stage").then((m) => ({ default: m.CoachStage })));

/** Holds the demo's place, at its own proportions, until the section nears the screen. */
export function CoachSlot({ data }: { data: CoachStageData }) {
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
  const hold = (
    <div className="pa-coach-hold aspect-[600/400] w-full max-[560px]:aspect-[358/360]" />
  );
  return (
    <div ref={box} className="w-full">
      {near ? <Suspense fallback={hold}>{<CoachStage data={data} />}</Suspense> : hold}
    </div>
  );
}
