"use client";

import type { Step } from "@pa/engine";
import { useCallback, useState } from "react";

import type { AttemptHandle } from "./use-attempt";

const load = () => import("./take-snapshot");

/**
 * Snapshots for a practical whose figure is drawn again from its events (every practical but the
 * pendulum, whose bench also keeps its clock and stopwatch): the camera and C take one of what
 * the step shows, and finishing Build, Measure, Tabulate or Plot for the first time takes one
 * for the notebook. `plot` is the graph the experiment asks for, for the Plot snapshot's caption.
 * The work is loaded with the first snapshot (take-snapshot.ts).
 */
export function useLabSnapshots(
  handle: AttemptHandle | undefined,
  plot: { readonly x: string; readonly y: string },
) {
  const [taken, setTaken] = useState<{ n: number; at: number }>();

  const take = useCallback(
    async (auto?: string, step?: Step) => {
      if (!handle) return;
      const n = await (await load()).takeSnapshot(handle, auto, step);
      if (n !== undefined) setTaken({ n, at: Date.now() });
    },
    [handle],
  );

  /**
   * Called as a step is finished, before it is: the first time, the step's snapshot goes in the
   * notebook. It is taken once the lab has moved on (call what this returns then), so the student
   * sees the next step first and "Fig. n taken" after it. The figure is the same: it is drawn from
   * the bench's events, which finishing a step does not change.
   */
  const finishing = useCallback(() => {
    if (!handle) return async () => undefined;
    const { step, completed } = handle.state;
    if (completed.includes(step)) return async () => undefined;
    return async () => {
      const caption = (await load()).autoCaption(handle, step, plot);
      if (caption) await take(caption, step);
    };
  }, [handle, plot, take]);

  const snapshot = useCallback(() => void take(), [take]);
  return { snapshot, taken, finishing };
}
