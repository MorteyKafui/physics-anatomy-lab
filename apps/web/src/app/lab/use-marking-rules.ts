"use client";

import { STEPS, type Step } from "@pa/engine";
import { useEffect, useState } from "react";

type MarkingRules = typeof import("./marking-rules");

/** The rules once loaded: a lab opened again (or drawn afresh) has them at once, with no loader. */
let loaded: MarkingRules | undefined;

/** Load the rules, trying again after a failed fetch (a flaky connection, a busy server). */
const load = async (tries = 4): Promise<MarkingRules> => {
  try {
    return (loaded = await import("./marking-rules"));
  } catch (e) {
    if (tries <= 1) throw e;
    await new Promise((r) => setTimeout(r, 500));
    return load(tries - 1);
  }
};

/**
 * The table and graph marking rules, loaded once the student reaches Predict, long before
 * Tabulate needs them. `waiting` is true from Tabulate on while they are still on their way: the
 * lab shows its loader then, so the coach never marks a table without its rules.
 */
export function useMarkingRules(step: Step | undefined) {
  const [rules, setRules] = useState<MarkingRules | undefined>(() => loaded);
  const at = step ? STEPS.indexOf(step) : -1;
  const wanted = at >= STEPS.indexOf("predict");
  useEffect(() => {
    if (!wanted || rules) return;
    let live = true;
    void load().then(
      (m) => live && setRules(m),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [wanted, rules]);
  return { rules, waiting: !rules && at >= STEPS.indexOf("tabulate") };
}
