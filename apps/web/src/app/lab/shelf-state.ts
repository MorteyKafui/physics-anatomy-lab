import type { ShelfDistractor } from "@pa/apparatus";
import { PENDULUM_PARTS, type PendulumPart } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";

/**
 * The apparatus shelf's state, kept apart from its drawing so the lab can know where the student
 * is without loading the shelf's art (e2e performance.spec.ts, the lab's JavaScript budget).
 */
export const DISTRACTORS: readonly ShelfDistractor[] = ["thermometer", "beaker", "spring"];
export type ShelfItem = PendulumPart | ShelfDistractor;

/** The shelf's order: fixed, so a student coming back finds things where they left them. */
export const SHELF: readonly ShelfItem[] = [
  "watch",
  "thermometer",
  "cork",
  "base",
  "spring",
  "thread",
  "rod",
  "beaker",
  "bob",
  "clamp",
];

const P = "experiments.simple-pendulum";
export const isNeeded = (i: ShelfItem): i is PendulumPart =>
  (PENDULUM_PARTS as readonly string[]).includes(i);
export const shelfName = (i: ShelfItem) =>
  isNeeded(i) ? t(`${P}.parts.${i}.name` as MessageKey) : t(`${P}.shelf.${i}.name` as MessageKey);

/** What the shelf events say: the parts picked so far, and the last wrong pick if it was last. */
export function shelfState(events: readonly { kind: string; data: unknown }[]) {
  const picked = new Set<PendulumPart>();
  let wrong: ShelfDistractor | undefined;
  let finished = false;
  for (const e of events) {
    if (e.kind !== "simple-pendulum.shelf") continue;
    if ((e.data as { done?: boolean } | null)?.done) finished = true;
    const pick = (e.data as { pick?: string } | null)?.pick as ShelfItem | undefined;
    if (!pick || !SHELF.includes(pick)) continue;
    if (isNeeded(pick)) {
      picked.add(pick);
      wrong = undefined;
    } else wrong = pick;
  }
  const all = PENDULUM_PARTS.every((p) => picked.has(p));
  return { picked, wrong, all, done: all && finished };
}
