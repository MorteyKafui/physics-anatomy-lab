"use client";

import { STEPS, type Step } from "@pa/engine";
import { useEffect, useState } from "react";

type MarkingRules = typeof import("./marking-rules");

const load = () => import("./marking-rules");

/**
 * The table and graph marking rules, loaded once the student reaches Predict, long before
 * Tabulate needs them. `waiting` is true from Tabulate on while they are still on their way: the
 * lab shows its loader then, so the coach never marks a table without its rules.
 */
export function useMarkingRules(step: Step | undefined) {
  const [rules, setRules] = useState<MarkingRules>();
  const at = step ? STEPS.indexOf(step) : -1;
  const wanted = at >= STEPS.indexOf("predict");
  useEffect(() => {
    if (!wanted || rules) return;
    let live = true;
    void load().then((m) => live && setRules(m));
    return () => {
      live = false;
    };
  }, [wanted, rules]);
  return { rules, waiting: !rules && at >= STEPS.indexOf("tabulate") };
}
