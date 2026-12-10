"use client";

import { OhmsLawPartView, type OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import { OHMS_LAW_SHELF_ART, type OhmsLawShelfDistractor } from "@pa/apparatus/ohms-law-shelf-art";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { CheckIcon, XIcon } from "@pa/ui/icons";

import { isNeeded, OHMS_SHELF, shelfName, type OhmsShelfItem } from "./shelf-state";

const P = "experiments.ohms-law";

/**
 * The Ohm's law apparatus shelf (ApparatusShelf board): everything the practical needs, and a
 * slide rheostat, a galvanometer and a torch bulb it does not, mixed as on a real shelf. The
 * student taps what they will use; a wrong pick goes back with the reason.
 */
export function OhmsLawShelf({
  picked,
  wrong,
  lit,
  onPick,
}: {
  picked: ReadonlySet<OhmsLawPart>;
  wrong: OhmsLawShelfDistractor | undefined;
  /** The next part to pick, lit at the Auto help level. */
  lit: OhmsLawPart | undefined;
  onPick: (item: OhmsShelfItem) => void;
}) {
  return (
    <div className="flex w-full max-w-[1040px] flex-col gap-3">
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.shelf.fig`)}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.shelf.title`)}</h2>
        <p className="text-soft">{t(`${P}.shelf.text`)}</p>
      </div>
      {wrong && (
        <p role="status" className="border border-danger bg-danger-wash px-3.5 py-2.5 text-sm">
          <span className="font-semibold">{shelfName(wrong)}: </span>
          {t(`${P}.shelf.${wrong}.why` as MessageKey)}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {OHMS_SHELF.map((item) => {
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
                    <OhmsLawPartView part={item} className="max-h-full w-auto" />
                  ) : (
                    <svg
                      viewBox={`0 0 ${OHMS_LAW_SHELF_ART.width} ${OHMS_LAW_SHELF_ART.height}`}
                      aria-hidden
                      className="iso iso-svg pa-figure max-h-full w-auto"
                      dangerouslySetInnerHTML={{ __html: OHMS_LAW_SHELF_ART.items[item] }}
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
