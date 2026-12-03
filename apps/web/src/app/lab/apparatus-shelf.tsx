"use client";

import { PendulumPartView, SHELF_ART, type ShelfDistractor } from "@pa/apparatus";
import { PENDULUM_PARTS, type PendulumPart } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { CheckIcon, XIcon } from "@pa/ui/icons";

/**
 * The apparatus shelf (ApparatusShelf board): everything the practical needs, and a few things
 * it does not, mixed as on a real shelf. The student taps what they will use; a wrong pick goes
 * back with the reason. Building starts once every part is on the bench.
 */
export const DISTRACTORS = Object.keys(SHELF_ART.items) as ShelfDistractor[];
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

export function ApparatusShelf({
  picked,
  wrong,
  lit,
  onPick,
}: {
  picked: ReadonlySet<PendulumPart>;
  wrong: ShelfDistractor | undefined;
  /** The next part to pick, lit at the Auto help level. */
  lit: PendulumPart | undefined;
  onPick: (item: ShelfItem) => void;
}) {
  return (
    <div className="flex w-full max-w-[1040px] flex-col gap-3">
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.shelf.fig`)}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.shelf.title`)}</h2>
        <p className="text-soft">{t(`${P}.shelf.text`)}</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {SHELF.map((item) => {
          const on = isNeeded(item) && picked.has(item);
          const no = item === wrong;
          return (
            <li key={item}>
              <button
                type="button"
                data-shelf={item}
                aria-pressed={on}
                onClick={() => onPick(item)}
                className={cn(
                  "relative flex aspect-square w-full flex-col items-center justify-end gap-1 border bg-surface p-2 focus-visible:outline-2 focus-visible:outline-ring",
                  on ? "border-ok" : no ? "border-danger" : "border-border",
                  item === lit && !on && "ring-2 ring-primary",
                )}
              >
                <span className="flex min-h-0 w-full flex-1 items-center justify-center">
                  {isNeeded(item) ? (
                    <PendulumPartView part={item} className="max-h-full w-auto" />
                  ) : (
                    <svg
                      viewBox={`0 0 ${SHELF_ART.width} ${SHELF_ART.height}`}
                      aria-hidden
                      className="iso iso-svg pa-figure max-h-full w-auto"
                      dangerouslySetInnerHTML={{ __html: SHELF_ART.items[item] }}
                    />
                  )}
                </span>
                <span className="flex items-center gap-1 text-sm font-medium">
                  {on && <CheckIcon className="size-4 text-ok" aria-hidden />}
                  {no && <XIcon className="size-4 text-danger" aria-hidden />}
                  {shelfName(item)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
