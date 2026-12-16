"use client";

import { t } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import { useId, useState, type KeyboardEvent } from "react";

/** Round to a least count, without the float dust (0.30000000000000004). */
export function snapTo(value: number, leastCount: number): number {
  const places = Math.max(0, Math.ceil(-Math.log10(leastCount) - 1e-9));
  return Number((Math.round(value / leastCount) * leastCount).toFixed(places));
}

/** The value a key press asks for, or undefined for a key the control does not use. */
export function keyStep(
  key: string,
  shift: boolean,
  { fine, coarse }: { fine: number; coarse: number },
): number | undefined {
  if (key === "ArrowUp" || key === "ArrowRight") return shift ? coarse : fine;
  if (key === "ArrowDown" || key === "ArrowLeft") return -(shift ? coarse : fine);
  if (key === "PageUp") return 10 * coarse;
  if (key === "PageDown") return -10 * coarse;
  return undefined;
}

/** A typed value, read leniently ("20", "20.0", "20,0", " 20 cm"), or undefined. */
export function parseTyped(text: string): number | undefined {
  const m = text.replace(",", ".").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

/**
 * A precise control (PreciseControl board): the value typed in, −1, −0.1, +0.1 and +1 buttons,
 * arrow keys (Shift for the larger step, Page Up and Page Down for ten of them), and every value
 * snapped to the instrument's least count, so a student can land exactly on 20.0 cm.
 */
export function PreciseControl({
  label,
  value,
  unit,
  min,
  max,
  leastCount,
  fine,
  coarse,
  disabled = false,
  cue,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  leastCount: number;
  /** The small step: one least count, usually. */
  fine: number;
  /** The large step. */
  coarse: number;
  disabled?: boolean;
  /** The step button the coach lights (Auto): −coarse, −fine, fine or coarse. */
  cue?: number | undefined;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const places = Math.max(0, Math.ceil(-Math.log10(leastCount) - 1e-9));
  const [typed, setTyped] = useState<string>();
  const go = (v: number) => {
    const next = snapTo(Math.min(max, Math.max(min, v)), leastCount);
    if (next !== value) onChange(next);
  };
  const commit = () => {
    if (typed === undefined) return;
    const v = parseTyped(typed);
    setTyped(undefined);
    if (v !== undefined) go(v);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
      return;
    }
    const by = keyStep(e.key, e.shiftKey, { fine, coarse });
    if (by === undefined) return;
    e.preventDefault();
    setTyped(undefined);
    go(value + by);
  };
  // A degree sign sits against its number (8°); other units after a space (0.1 cm).
  const withUnit = (n: number | string) => (unit === "°" ? `${n}°` : `${n} ${unit}`);
  const fmt = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
  // Page Up and Page Down move ten large steps, said only when that is within the range.
  const page = 10 * coarse;
  return (
    <div role="group" aria-labelledby={`${id}-label`} className="group flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-xs text-muted-foreground">
        {label}
      </span>
      <div className="flex items-center gap-1">
        {[-coarse, -fine].map((by) => (
          <Button
            key={by}
            variant="outline"
            size="sm"
            className="min-w-11 font-mono aria-[current=step]:ring-2 aria-[current=step]:ring-primary"
            disabled={disabled || value <= min}
            aria-current={cue === by ? "step" : undefined}
            aria-label={t("lab.precise.by", { by: withUnit(fmt(by)) })}
            onClick={() => go(value + by)}
          >
            {fmt(by)}
          </Button>
        ))}
        <input
          id={id}
          inputMode="decimal"
          aria-describedby={`${id}-hint`}
          disabled={disabled}
          value={typed ?? value.toFixed(places)}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={commit}
          onKeyDown={onKey}
          className="h-9 w-24 border border-input bg-background px-2 text-right font-mono focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={label}
        />
        <span className="px-1 text-sm text-muted-foreground">{unit}</span>
        {[fine, coarse].map((by) => (
          <Button
            key={by}
            variant="outline"
            size="sm"
            className="min-w-11 font-mono aria-[current=step]:ring-2 aria-[current=step]:ring-primary"
            disabled={disabled || value >= max}
            aria-current={cue === by ? "step" : undefined}
            aria-label={t("lab.precise.by", { by: withUnit(fmt(by)) })}
            onClick={() => go(value + by)}
          >
            {fmt(by)}
          </Button>
        ))}
      </div>
      {/* On a wide screen the keys are shown while the control is in use, so the bench stays in
          view. */}
      <span
        id={`${id}-hint`}
        // Hidden until the control is focused, but always taking its space: when focus leaves, nothing
        // below it moves, so a click that blurred the box lands where it was aimed.
        className="max-w-xs text-xs text-muted-foreground md:invisible md:group-focus-within:visible"
      >
        {t("lab.precise.hint", {
          fine: withUnit(fine),
          coarse: withUnit(coarse),
          page: page < max - min ? ` ${t("lab.precise.page", { page: withUnit(page) })}` : "",
          min: min.toFixed(places),
          max: withUnit(max.toFixed(places)),
          leastCount: withUnit(leastCount),
        })}
      </span>
    </div>
  );
}
