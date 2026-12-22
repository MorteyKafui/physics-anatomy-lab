"use client";

import { useEffect, useState } from "react";

import type { ExamPaper } from "./paper";
import { PAPERS } from "./papers";

/**
 * The exam's paper and its sheets, loaded only while an exam is sat, so practice never downloads a
 * marking scheme.
 */
export function useExamPaper(experimentId: string, sitting: boolean) {
  const [loaded, setLoaded] = useState<{
    paper: ExamPaper;
    ui: typeof import("./answers") & typeof import("./bar") & typeof import("./question");
  }>();
  useEffect(() => {
    if (!sitting || loaded) return;
    let live = true;
    void Promise.all([
      PAPERS[experimentId]!(),
      import("./answers"),
      import("./bar"),
      import("./question"),
    ]).then(([{ paper }, answers, bar, question]) => {
      if (live) setLoaded({ paper, ui: { ...answers, ...bar, ...question } });
    });
    return () => {
      live = false;
    };
  }, [experimentId, sitting, loaded]);
  return loaded;
}
