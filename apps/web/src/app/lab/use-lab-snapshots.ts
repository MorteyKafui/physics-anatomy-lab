"use client";

import { graphProjection, replay, tableProjection, visibleSnapshots, type Step } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import { useCallback, useState } from "react";

import type { AttemptHandle } from "./use-attempt";
import { newSnapshotId, snapshotKindFor, useSnapshots } from "./use-snapshots";

/**
 * Snapshots for a practical whose figure is drawn again from its events (every practical but the
 * pendulum, whose bench also keeps its clock and stopwatch): the camera and C take one of what
 * the step shows, and finishing Build, Measure, Tabulate or Plot for the first time takes one
 * for the notebook. `plot` is the graph the experiment asks for, for the Plot snapshot's caption.
 */
export function useLabSnapshots(
  handle: AttemptHandle | undefined,
  plot: { readonly x: string; readonly y: string },
) {
  const shots = useSnapshots(handle);
  const [taken, setTaken] = useState<{ n: number; at: number }>();
  const { run, now } = shots;

  const take = useCallback(
    async (auto?: string) => {
      if (!handle) return;
      const step = handle.state.step;
      const kind = snapshotKindFor(step);
      const ok = await run({
        type: "take",
        id: newSnapshotId(),
        kind,
        step,
        caption: auto ?? t(`lab.snapshot.yours.${kind}` as MessageKey),
        auto: auto !== undefined,
      });
      if (ok) setTaken({ n: visibleSnapshots(now()).length, at: Date.now() });
    },
    [handle, run, now],
  );

  /** The caption of the snapshot a step's first finish takes, or none for that step. */
  const autoCaption = useCallback(
    (step: Step): string | undefined => {
      if (step === "build" || step === "measure" || step === "tabulate")
        return t(`lab.snapshot.auto.${step}`);
      if (step !== "plot" || !handle) return undefined;
      const columns = replay(tableProjection, handle.attempt, handle.events).columns;
      const sheet = replay(graphProjection, handle.attempt, handle.events).sheet;
      const on = sheet ? { x: sheet.x.column, y: sheet.y.column } : plot;
      const symbol = (id: string) => columns.find((c) => c.id === id)?.symbol ?? id;
      return t("lab.snapshot.auto.plot", { y: symbol(on.y), x: symbol(on.x) });
    },
    [handle, plot],
  );

  /** Called as a step is finished: the first time, its snapshot goes in the notebook. */
  const onFinishStep = useCallback(async () => {
    if (!handle) return;
    const { step, completed } = handle.state;
    const caption = autoCaption(step);
    if (caption && !completed.includes(step)) await take(caption);
  }, [handle, autoCaption, take]);

  const snapshot = useCallback(() => void take(), [take]);
  return { snapshot, taken, onFinishStep };
}
