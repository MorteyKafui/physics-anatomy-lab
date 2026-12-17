"use client";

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
    async (auto?: string) => {
      if (!handle) return;
      const n = await (await load()).takeSnapshot(handle, auto);
      if (n !== undefined) setTaken({ n, at: Date.now() });
    },
    [handle],
  );

  /** Called as a step is finished: the first time, its snapshot goes in the notebook. */
  const onFinishStep = useCallback(async () => {
    if (!handle) return;
    const { step, completed } = handle.state;
    if (completed.includes(step)) return;
    const caption = (await load()).autoCaption(handle, step, plot);
    if (caption) await take(caption);
  }, [handle, plot, take]);

  const snapshot = useCallback(() => void take(), [take]);
  return { snapshot, taken, onFinishStep };
}
