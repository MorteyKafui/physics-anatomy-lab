"use client";

import type { ReactElement } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/**
 * What an icon button is and does, shown when the pointer rests on it or the keyboard reaches it:
 * its name, its shortcut key and one line on what it does. The button keeps its own accessible
 * name; the tip is for people who see the icon. Give it the button (or link) itself as the child.
 */
export function Tip({
  name,
  does,
  keys,
  side = "bottom",
  children,
}: {
  readonly name: string;
  /** One short line: what a press does. Leave it out where the name says it all. */
  readonly does?: string | undefined;
  /** The shortcut key, as it is printed on the keyboard. */
  readonly keys?: string | undefined;
  readonly side?: "top" | "right" | "bottom" | "left";
  readonly children: ReactElement;
}) {
  return (
    <Tooltip>
      {/* A short rest first, so tips do not flash as the pointer crosses the toolbar. */}
      <TooltipTrigger delay={350} render={children} />
      <TooltipContent
        side={side}
        sideOffset={8}
        data-tip
        className="flex-col items-start gap-0.5 px-3 py-2 motion-reduce:animate-none"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          {name}
          {keys && (
            <kbd className="border border-background/40 px-1 font-mono text-[11px] leading-4 font-normal">
              {keys}
            </kbd>
          )}
        </span>
        {does && <span>{does}</span>}
      </TooltipContent>
    </Tooltip>
  );
}
