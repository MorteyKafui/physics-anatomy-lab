"use client";

import { cn } from "@pa/ui";
import { CheckIcon, XIcon } from "@pa/ui/icons";
import type { ReactNode } from "react";

/**
 * An experiment's apparatus shelf (ApparatusShelf board): everything the experiment needs, mixed
 * with things it does not, as on a real shelf. The student taps what they will use; a wrong pick
 * goes back with the reason. Each experiment gives its own things, words and pictures.
 */
export function ShelfView<Item extends string>({
  fig,
  title,
  text,
  items,
  picked,
  wrong,
  why,
  lit,
  name,
  art,
  picture,
  onPick,
  columns,
  nameClass,
}: {
  fig: string;
  title: string;
  text: string;
  items: readonly Item[];
  /** Whether a thing is needed and has been taken. */
  picked: (item: Item) => boolean;
  /** The last wrong pick, and why it is not needed. */
  wrong: Item | undefined;
  why: string | undefined;
  /** The next part to pick, lit at the Auto help level. */
  lit: Item | undefined;
  name: (item: Item) => string;
  /** The drawings of the things that belong to no bench. */
  art: { width: number; height: number; items: Readonly<Record<string, string>> };
  /** A bench's own part, drawn by its figure. */
  picture: (item: Item, className: string) => ReactNode;
  onPick: (item: Item) => void;
  /** How many stand side by side at each width. */
  columns: string;
  nameClass?: string;
}) {
  return (
    <div className="flex w-full max-w-[1040px] flex-col gap-3">
      <div>
        <p className="text-sm text-muted-foreground">{fig}</p>
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        <p className="text-soft">{text}</p>
      </div>
      {wrong && (
        <p role="status" className="border border-danger bg-danger-wash px-3.5 py-2.5 text-sm">
          <span className="font-semibold">{name(wrong)}: </span>
          {why}
        </p>
      )}
      <ul className={cn("grid gap-2", columns)}>
        {items.map((item) => {
          const on = picked(item);
          const no = item === wrong;
          const drawing = art.items[item];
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
                  {drawing !== undefined ? (
                    <svg
                      viewBox={`0 0 ${art.width} ${art.height}`}
                      aria-hidden
                      className="iso iso-svg pa-figure absolute inset-0 size-full!"
                      dangerouslySetInnerHTML={{ __html: drawing }}
                    />
                  ) : (
                    picture(item, "absolute inset-0 size-full!")
                  )}
                </span>
                <span className={cn("flex items-center gap-1 text-sm font-medium", nameClass)}>
                  {on && <CheckIcon className="size-4 shrink-0 text-ok" aria-hidden />}
                  {no && <XIcon className="size-4 shrink-0 text-danger" aria-hidden />}
                  {name(item)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
