"use client";

import { MixturesPartView, type MixturesPart } from "@pa/apparatus/mixtures-figure";
import { MIXTURES_SHELF_ART, type MixturesShelfDistractor } from "@pa/apparatus/mixtures-shelf-art";
import { t } from "@pa/i18n";
// The shelf's own words load with it (the lab's JavaScript budget).
import "@pa/i18n/mixtures-shelf";
import { cn } from "@pa/ui";
import { CheckIcon, XIcon } from "@pa/ui/icons";

import {
  isNeeded,
  MIXTURES_SHELF,
  notNeededWhy,
  shelfName,
  type MixturesMethod,
  type MixturesShelfItem,
} from "./shelf-state";

const P = "experiments.mixtures";

/**
 * A method of mixtures experiment's apparatus shelf (ApparatusShelf board): everything the
 * experiment needs, mixed with things it does not (a polystyrene cup, a test tube, a spring
 * balance, and the other method's parts), as on a real shelf. The student taps what they will use; a wrong pick goes back
 * with the reason.
 */
export function MixturesShelf({
  method,
  picked,
  wrong,
  lit,
  onPick,
}: {
  method: MixturesMethod;
  picked: ReadonlySet<MixturesPart>;
  wrong: MixturesShelfItem | undefined;
  /** The next part to pick, lit at the Auto help level. */
  lit: MixturesPart | undefined;
  onPick: (item: MixturesShelfItem) => void;
}) {
  return (
    <div className="flex w-full max-w-[1040px] flex-col gap-3">
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.shelf.fig`)}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.shelf.title`)}</h2>
        <p className="text-soft">{t(`${P}.shelf.text.${method}`)}</p>
      </div>
      {wrong && (
        <p role="status" className="border border-danger bg-danger-wash px-3.5 py-2.5 text-sm">
          <span className="font-semibold">{shelfName(wrong)}: </span>
          {notNeededWhy(method, wrong)}
        </p>
      )}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {MIXTURES_SHELF[method].map((item) => {
          const needed = isNeeded(method, item);
          const on = needed && picked.has(item);
          const no = item === wrong;
          const distractor = item in MIXTURES_SHELF_ART.items;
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
                <span className="relative min-h-0 w-full flex-1">
                  {distractor ? (
                    <svg
                      viewBox={`0 0 ${MIXTURES_SHELF_ART.width} ${MIXTURES_SHELF_ART.height}`}
                      aria-hidden
                      className="iso iso-svg pa-figure absolute inset-0 size-full!"
                      dangerouslySetInnerHTML={{
                        __html: MIXTURES_SHELF_ART.items[item as MixturesShelfDistractor],
                      }}
                    />
                  ) : (
                    <MixturesPartView
                      part={item as MixturesPart}
                      className="absolute inset-0 size-full!"
                    />
                  )}
                </span>
                <span className="flex items-center gap-1 text-center text-sm font-medium">
                  {on && <CheckIcon className="size-4 shrink-0 text-ok" aria-hidden />}
                  {no && <XIcon className="size-4 shrink-0 text-danger" aria-hidden />}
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
