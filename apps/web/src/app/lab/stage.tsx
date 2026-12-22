"use client";
// The stage (LabRoom board): the bench takes all of it, the same in every experiment. What the
// student works with is in the guide beside it; only a close-up and the key to the letters are
// laid on it, in the corners the drawing leaves empty.
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";
import type { ReactNode } from "react";

const CLOSE_UP = {
  small: "md:w-[clamp(120px,14cqw,210px)]",
  medium: "md:w-[clamp(168px,19cqw,250px)]",
  wide: "md:w-[clamp(280px,34cqw,440px)]",
};

export function Stage({
  label,
  children,
  closeUp,
  size = "medium",
  parts,
  status,
}: {
  /** The stage's name, for screen readers. */
  label: string;
  /** The bench. */
  children: ReactNode;
  /** An instrument leaned in to and read: the dials, the image, the thermometer. */
  closeUp?: ReactNode;
  /** How much of the corner it needs: wide is two or three side by side (dials, views). */
  size?: keyof typeof CLOSE_UP;
  /** With the labels on, what each letter on the bench stands for. */
  parts?: readonly (readonly [letter: string | undefined, name: string])[] | false | undefined;
  /** What has just changed on the bench, said to a screen reader. */
  status?: string | undefined;
}) {
  return (
    <section
      aria-label={label}
      className="relative flex min-w-0 flex-col gap-3 bg-[radial-gradient(ellipse_60%_55%_at_50%_48%,var(--pa-ink-800),var(--background)_75%)] p-4 md:flex-1 md:overflow-hidden md:p-0"
    >
      {children}
      {closeUp && (
        <div
          data-close-ups
          className={cn(
            "flex w-full flex-col gap-2 md:absolute md:top-4 md:left-4 md:z-10",
            CLOSE_UP[size],
          )}
        >
          {closeUp}
        </div>
      )}
      {parts && parts.length > 0 && (
        <figure
          aria-label={t("lab.labels.key")}
          className="flex flex-col gap-1.5 border border-border bg-background/90 px-3.5 py-3 text-sm md:pointer-events-none md:absolute md:top-4 md:right-4 md:z-10 md:max-w-60"
        >
          <figcaption className="font-semibold">{t("lab.labels.key")}</figcaption>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {parts.map(([letter, name]) => (
              <div key={name} className="contents">
                <dt className="font-mono font-semibold">{letter}</dt>
                <dd>{name}</dd>
              </div>
            ))}
          </dl>
        </figure>
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {status ?? ""}
      </div>
    </section>
  );
}
