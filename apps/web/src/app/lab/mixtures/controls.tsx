"use client";

// The two mixtures experiments' controls: where the eye is as a scale is read, and the stirrer and
// the lid.
import { Button } from "@pa/ui/components/button";

import { msg } from "../message";

/** Where the eye is when reading a scale: above it looks down, below it looks up, degrees. */
export const EYE = { above: 20, level: 0, below: -20 } as const;
export type Eye = keyof typeof EYE;
const EYES = Object.keys(EYE) as Eye[];

/** `words` is the start of the experiment's keys. */
export function EyeChoice({
  words,
  label,
  eye,
  onChoose,
}: {
  words: string;
  label: string;
  eye: Eye;
  onChoose: (eye: Eye) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-0.5 border border-border bg-surface p-0.5"
    >
      {EYES.map((e) => (
        <button
          key={e}
          type="button"
          aria-pressed={eye === e}
          onClick={() => onChoose(e)}
          className={
            eye === e
              ? "h-8 flex-1 bg-foreground px-3 text-sm font-medium text-background"
              : "h-8 flex-1 px-3 text-sm font-medium text-soft"
          }
        >
          {msg(`${words}.eye.${e}`)}
        </button>
      ))}
    </div>
  );
}

/** Something on or off, drawn light while it is on, as on the board. */
export function Toggle({
  on,
  next,
  disabled = false,
  onPress,
  children,
}: {
  on: boolean;
  /** The coach asks for it next. */
  next: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: string;
}) {
  return (
    <Button
      variant="outline"
      className={
        on
          ? "flex-1 border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background dark:border-foreground dark:bg-foreground dark:hover:bg-foreground/90"
          : "flex-1"
      }
      aria-pressed={on}
      aria-current={next ? "step" : undefined}
      disabled={disabled}
      onClick={onPress}
    >
      {children}
    </Button>
  );
}
