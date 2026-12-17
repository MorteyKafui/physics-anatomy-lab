import {
  decideSnapshot,
  graphProjection,
  replay,
  snapshotsProjection,
  tableProjection,
  visibleSnapshots,
  type Step,
} from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";

import type { AttemptHandle } from "./use-attempt";
import { newSnapshotId, snapshotKindFor } from "./use-snapshots";

/**
 * Taking a snapshot, loaded the first time one is taken (use-lab-snapshots.ts), so a practical's
 * first visit stays inside the lab's JavaScript budget. Returns how many snapshots the student now
 * has, or undefined if none was taken.
 */
export async function takeSnapshot(
  handle: AttemptHandle,
  auto?: string,
): Promise<number | undefined> {
  const step = handle.state.step;
  const kind = snapshotKindFor(step);
  const before = replay(snapshotsProjection, handle.attempt, handle.events);
  const d = decideSnapshot(before, {
    type: "take",
    id: newSnapshotId(),
    kind,
    step,
    caption: auto ?? t(`lab.snapshot.yours.${kind}` as MessageKey),
    auto: auto !== undefined,
  });
  if (!d.ok) return undefined;
  await handle.record(d.events);
  return visibleSnapshots(before).length + 1;
}

/** The caption of the snapshot a step's first finish takes, or none for that step. */
export function autoCaption(
  handle: AttemptHandle,
  step: Step,
  plot: { readonly x: string; readonly y: string },
): string | undefined {
  if (step === "build" || step === "measure" || step === "tabulate")
    return t(`lab.snapshot.auto.${step}`);
  if (step !== "plot") return undefined;
  const columns = replay(tableProjection, handle.attempt, handle.events).columns;
  const sheet = replay(graphProjection, handle.attempt, handle.events).sheet;
  const on = sheet ? { x: sheet.x.column, y: sheet.y.column } : plot;
  const symbol = (id: string) => columns.find((c) => c.id === id)?.symbol ?? id;
  return t("lab.snapshot.auto.plot", { y: symbol(on.y), x: symbol(on.x) });
}
