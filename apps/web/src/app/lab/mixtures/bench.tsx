"use client";

// The method of mixtures bench, loaded the first time a step shows it (Question does not), so the
// lab stays inside its JavaScript budget. Shared by both mixtures experiments.

import { ThermometerTrace } from "@pa/apparatus/calorimeter";
import {
  MIXTURES_VIEWBOX,
  MixturesFigure,
  type MixturesFigureProps,
} from "@pa/apparatus/mixtures-figure";
import { t } from "@pa/i18n";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import { useCallback, useEffect, useRef, useState } from "react";

export { ThermometerTrace };

const V = MIXTURES_VIEWBOX;
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
  realColour: t("figure.view.real"),
};
/** Narrower than this (px), the workspace slides instead of shrinking the bench past reading. */
const MIN_BENCH = 520;

/**
 * The mixtures bench in a view that zooms and pans, in real colour (the line drawing a switch
 * away). Narrower than a readable bench it slides sideways, so nothing is cut off.
 */
export function MixturesBenchStage({
  figure,
  reserve = 300,
}: {
  figure: MixturesFigureProps;
  /** Height of the screen (px) the rest of the lab takes, so the bench and what is under it fit. */
  reserve?: number;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState({ max: 0, at: 0 });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setSlide({ max: Math.max(0, el.scrollWidth - el.clientWidth), at: el.scrollLeft });
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);
  return (
    <div
      className="flex w-full flex-col gap-1.5"
      style={{
        maxWidth: `min(1100px, max(320px, calc((100dvh - ${reserve}px) * ${V.width / V.height})))`,
      }}
    >
      <FigureViewport words={VIEW_WORDS} className="w-full">
        <div
          ref={scroller}
          data-workspace
          {...(slide.max > 0
            ? {
                tabIndex: 0,
                role: "region",
                "aria-label": t("experiments.mixtures.workspace.label"),
              }
            : {})}
          onScroll={measure}
          className="w-full touch-pan-x touch-pan-y overflow-x-auto scroll-smooth overscroll-x-contain [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div
            className="relative w-full"
            style={{ minWidth: MIN_BENCH, aspectRatio: `${V.width} / ${V.height}` }}
          >
            <MixturesFigure {...figure} className="absolute inset-0 block size-full" />
          </div>
        </div>
      </FigureViewport>
      {slide.max > 0 && (
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="shrink-0">{t("experiments.mixtures.workspace.slide")}</span>
          <input
            type="range"
            min={0}
            max={slide.max}
            step={1}
            value={slide.at}
            onChange={(e) =>
              scroller.current?.scrollTo({ left: Number(e.target.value), behavior: "smooth" })
            }
            className="min-w-0 flex-1 accent-[var(--pa-accent)]"
          />
        </label>
      )}
    </div>
  );
}

/**
 * The thermometer close up, as a student leans in to read it to 0.1 °C: the stem's scale with a
 * division every degree, numbered every five, and the mercury at the reading. Seen from above or
 * below, the column seems to sit at another division (parallax), by what the caller passes.
 */
export function ThermometerCloseUp({
  reading,
  seem = 0,
  caption,
}: {
  /** What the thermometer truly shows, °C. */
  reading: number;
  /** How far the column seems to move from where the eye is, °C. */
  seem?: number;
  caption: string;
}) {
  // 12 drawing units a degree, the reading at the middle; 8 degrees either side.
  const PX = 12;
  const mid = 70;
  const y = (c: number) => mid - (c - reading) * PX;
  const ticks = [];
  for (let c = Math.floor(reading - 6); c <= Math.ceil(reading + 6); c += 1) {
    const long = c % 5 === 0;
    ticks.push(
      <g key={c}>
        <line x1={58} x2={long ? 76 : 70} y1={y(c)} y2={y(c)} className="iso-line" />
        {long && (
          <text x={80} y={y(c) + 4} fontSize={11} className="pa-label">
            {c}
          </text>
        )}
      </g>,
    );
  }
  return (
    <figure
      data-close-up="thermometer"
      className="flex flex-col gap-1 border border-border bg-surface p-1.5"
    >
      <svg
        viewBox="0 0 120 140"
        role="img"
        aria-label={caption}
        className="iso iso-svg pa-figure mx-auto w-full max-w-40 overflow-hidden!"
      >
        <g data-material="glass">
          <rect x={40} y={0} width={20} height={140} className="iso-fill pa-card-frame" />
        </g>
        <line
          x1={50}
          x2={50}
          y1={140}
          y2={y(reading + seem)}
          className="pa-mercury"
          strokeWidth={3}
        />
        {ticks}
      </svg>
      <figcaption className="px-1 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}
