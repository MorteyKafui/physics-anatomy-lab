"use client";

import { PendulumPartView } from "@pa/apparatus/pendulum-bench";
import { SHELF_ART } from "@pa/apparatus/shelf-art";
import type { PendulumPart } from "@pa/experiments";
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";
import { CheckIcon, XIcon } from "@pa/ui/icons";

import { isNeeded, SHELF, shelfName, type ShelfItem } from "./shelf-state";
import type { ShelfDistractor } from "@pa/apparatus/shelf-art";

const P = "experiments.simple-pendulum";

/**
 * The apparatus shelf (ApparatusShelf board): everything the practical needs, and a few things
 * it does not, mixed as on a real shelf. The student taps what they will use; a wrong pick goes
 * back with the reason. Building starts once every part is on the bench.
 */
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
                aria-current={item === lit && !on ? "step" : undefined}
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
