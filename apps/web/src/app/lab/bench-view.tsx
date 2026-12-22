// The view every experiment's bench is drawn in (LabRoom board): it fills the stage, starts whole
// at 100% and only the student zooms it.
import { t } from "@pa/i18n";
import { FigureViewport, type FigureViewportProps } from "@pa/ui/components/figure-viewport";
import { useContext, type CSSProperties } from "react";

import { BenchOverlay, BenchTools } from "./bench-overlay";

/** The zoom and pan controls' words (the shared figure viewport). */
export const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
};

export function BenchView(props: Pick<FigureViewportProps, "children">) {
  return (
    <FigureViewport
      {...props}
      fill
      controls={useContext(BenchTools)}
      overlay={useContext(BenchOverlay)}
      words={VIEW_WORDS}
    />
  );
}

/**
 * A drawing as large as the stage lets it be, whole: as wide as the stage or as tall, whichever it
 * meets first. On a phone it is as wide as the page. For the element that holds the drawing.
 */
export const BENCH_FIT = "w-full shrink-0 md:w-[min(100cqw,calc(100cqh*var(--bench-shape)))]";
export const benchShape = (v: { width: number; height: number }) =>
  ({ "--bench-shape": v.width / v.height }) as CSSProperties;
