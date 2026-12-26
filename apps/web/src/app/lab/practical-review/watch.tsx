"use client";
// Watch both in every practical's Review (FixExperiment board, "Review: converging lens"; the
// pendulum's own replay is ../watch-both.tsx): the student's way beside the right way, on the
// practical's own Anatomy bench, each side with its own number. Still pictures, so reduced motion
// needs nothing more. Each practical gives its own pictures (watch-<practical>.tsx), passed in by
// its Review page, so no page carries another practical's figures.
import type { Json } from "@pa/engine";
import { t } from "@pa/i18n";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@pa/ui/components/dialog";
import type { ReactNode } from "react";

export interface WatchSide {
  figure: ReactNode;
  caption: string;
}

/** The two pictures for a mistake, or none where the bench cannot show it. */
export type WatchFor = (
  mistake: { rule: string; params: Record<string, string | number> },
  readings: readonly { id: string; data: Json }[],
) => { yours: WatchSide; right: WatchSide } | undefined;

export function WatchPair({
  open,
  onOpenChange,
  title,
  pair,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  pair: { yours: WatchSide; right: WatchSide };
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("lab.close")} className="text-sm sm:max-w-[820px]">
        <DialogTitle className="text-base font-semibold">{t("review.any.watch")}</DialogTitle>
        <DialogDescription className="text-soft">{title}</DialogDescription>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Side label={t("review.any.watchYours")} side={pair.yours} tone="warn" />
          <Side label={t("review.any.watchRight")} side={pair.right} tone="ok" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Side({ label, side, tone }: { label: string; side: WatchSide; tone: "warn" | "ok" }) {
  return (
    <figure
      className={
        tone === "warn"
          ? "flex flex-col gap-2 border border-warn bg-background p-2.5"
          : "flex flex-col gap-2 border border-ok bg-background p-2.5"
      }
    >
      <span className={tone === "warn" ? "text-xs text-warn" : "text-xs text-ok"}>{label}</span>
      <div className="flex justify-center">{side.figure}</div>
      <figcaption className="text-soft">{side.caption}</figcaption>
    </figure>
  );
}
