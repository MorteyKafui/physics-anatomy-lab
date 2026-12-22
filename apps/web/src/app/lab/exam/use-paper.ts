"use client";

import { useEffect, useState } from "react";

import type { ExamPaper } from "./paper";

/** Loads the experiment's own exam paper: () => import("../exam/papers/<id>"). */
export type LoadPaper = () => Promise<{ paper: ExamPaper }>;

/**
 * The exam's paper and its sheets, loaded only while an exam is sat, so practice never downloads a
 * marking scheme. Each lab gives its own paper: loading any of them from the shared frame would put
 * a copy of every one in every lab's files, and in the offline pack.
 */
export function useExamPaper(load: LoadPaper, sitting: boolean) {
  const [loaded, setLoaded] = useState<{
    paper: ExamPaper;
    ui: typeof import("./answers") & typeof import("./bar") & typeof import("./question");
  }>();
  useEffect(() => {
    if (!sitting || loaded) return;
    let live = true;
    void Promise.all([load(), import("./answers"), import("./bar"), import("./question")]).then(
      ([{ paper }, answers, bar, question]) => {
        if (live) setLoaded({ paper, ui: { ...answers, ...bar, ...question } });
      },
    );
    return () => {
      live = false;
    };
  }, [load, sitting, loaded]);
  return loaded;
}
