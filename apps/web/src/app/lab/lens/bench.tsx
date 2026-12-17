"use client";

// The lens bench, loaded the first time a step shows it (Question does not), so the lab stays
// inside its JavaScript budget. Shared by both lens experiments.

import {
  closeUpViewBox,
  LENS_VIEWBOX,
  LensFigure,
  markAt,
  scaleAt,
  ScreenCard,
  type LensFigureProps,
  type LensHolder,
} from "@pa/apparatus/converging-lens-figure";
import { EyeView } from "@pa/apparatus/optical-bench";
import { t, type MessageKey } from "@pa/i18n";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const V = LENS_VIEWBOX;
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
  realColour: t("figure.view.real"),
};
/**
 * Narrower than this (px), the workspace slides instead of shrinking the bench: below it the
 * holders' handles would come closer than a fingertip, and the scale could not be read.
 */
const MIN_BENCH = 560;
const holderName = (h: LensHolder) => t(`experiments.lens.parts.${h}.name` as MessageKey);
/** A place on the scale to the millimetre, m. */
const mm = (m: number) => Number((Math.round(m * 1000) / 1000).toFixed(3));

/**
 * The lens bench in a view that zooms and pans, in real colour (the line drawing a switch away).
 * Each holder the student may move has a handle on its saddle: drag it along the bench, or focus
 * it and use the arrow keys (0.1 cm a press, 1 cm with Shift), as the precise controls do.
 */
export function LensBenchStage({
  figure,
  movable = [],
  cue,
  onMove,
  reserve = 260,
}: {
  figure: LensFigureProps;
  /** The holders the student can move here, with their handles. */
  movable?: readonly LensHolder[];
  /** The holder the coach points to next: marked as the current step. */
  cue?: LensHolder | undefined;
  onMove?: (holder: LensHolder, m: number) => void;
  /** Height of the screen (px) the rest of the lab takes, so the bench and what is under it fit. */
  reserve?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState({ max: 0, at: 0 });
  const [drag, setDrag] = useState<{ holder: LensHolder; m: number }>();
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

  const at = { ...figure.at, ...(drag ? { [drag.holder]: drag.m } : {}) };
  const toDrawing = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: V.x + ((clientX - r.left) / r.width) * V.width,
      y: V.y + ((clientY - r.top) / r.height) * V.height,
    };
  };
  const startDrag = (h: LensHolder, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !onMove) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = at[h] ?? 0;
    const grab = scaleAt(toDrawing(e.clientX, e.clientY)) - from;
    let last = from;
    const move = (ev: PointerEvent) => {
      last = mm(Math.min(0.99, Math.max(0.01, scaleAt(toDrawing(ev.clientX, ev.clientY)) - grab)));
      setDrag({ holder: h, m: last });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(undefined);
      if (Math.abs(last - from) >= 0.0005) onMove(h, last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const onKey = (h: LensHolder, e: KeyboardEvent<HTMLElement>) => {
    if (!onMove) return;
    const step = e.shiftKey ? 0.01 : 0.001;
    const d =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? step
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -step
          : 0;
    if (!d) return;
    e.preventDefault();
    onMove(h, mm((at[h] ?? 0) + d));
  };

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
            ? { tabIndex: 0, role: "region", "aria-label": t("experiments.lens.workspace.label") }
            : {})}
          onScroll={measure}
          className="w-full touch-pan-x touch-pan-y overflow-x-auto scroll-smooth overscroll-x-contain [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div
            ref={box}
            className="relative w-full"
            style={{ minWidth: MIN_BENCH, aspectRatio: `${V.width} / ${V.height}` }}
          >
            <LensFigure {...figure} at={at} className="absolute inset-0 block size-full" />
            {movable.map((h) => {
              const m = at[h] ?? 0;
              const p = markAt(h, m);
              const cm = (m * 100).toFixed(1);
              return (
                <button
                  key={h}
                  type="button"
                  role="slider"
                  data-holder-handle={h}
                  aria-label={holderName(h)}
                  aria-valuemin={1}
                  aria-valuemax={99}
                  aria-valuenow={Number(cm)}
                  aria-valuetext={`${cm} cm`}
                  aria-current={cue === h ? "step" : undefined}
                  onPointerDown={(e) => startDrag(h, e)}
                  onKeyDown={(e) => onKey(h, e)}
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
                  }
                  className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none border-2 border-transparent hover:border-primary focus-visible:outline-2 focus-visible:outline-ring aria-[current=step]:border-primary"
                  style={{
                    left: `${((p.x - V.x) / V.width) * 100}%`,
                    top: `${((p.y - 8 - V.y) / V.height) * 100}%`,
                    width: "clamp(24px, 3.4%, 40px)",
                  }}
                />
              );
            })}
          </div>
        </div>
      </FigureViewport>
      {slide.max > 0 && (
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="shrink-0">{t("experiments.lens.workspace.slide")}</span>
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
 * A close-up of part of the bench, as a student leans in: the screen with its image while
 * focusing, or the pins while looking for parallax. The same drawing at the same places.
 */
export function LensCloseUp({
  figure,
  holders,
  caption,
  className,
}: {
  figure: LensFigureProps;
  holders: readonly LensHolder[];
  caption: string;
  className?: string;
}) {
  return (
    <figure
      data-close-up={holders.join(" ")}
      className={`flex flex-col gap-1 overflow-hidden border border-border bg-surface p-1.5 ${className ?? ""}`}
    >
      {holders.length === 1 && holders[0] === "screen" ? (
        <ScreenCard image={figure.image} label={caption} className="mx-auto w-full max-w-56" />
      ) : (
        <LensFigure
          {...figure}
          letters={undefined}
          viewBox={closeUpViewBox(holders, figure.at ?? {})}
          label={caption}
          className="w-full overflow-hidden!"
        />
      )}
      <figcaption className="px-1 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/**
 * The view through the lens from the left, the middle and the right of the head's travel (the
 * approved board): where the image's tip seems beside the search pin's. Together in all three is
 * no parallax.
 */
export function PinsEyeViews({
  views,
  labels,
  sideNames,
  caption,
  verdict,
}: {
  views: readonly ({ across: number; up: number } | undefined)[];
  labels: readonly string[];
  sideNames: readonly string[];
  caption: string;
  verdict: { text: string; clear: boolean };
}) {
  return (
    <figure data-close-up="eye" className="flex flex-col gap-2 border border-border bg-surface p-3">
      <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>
      <div className="flex gap-2">
        {views.map((v, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <EyeView apart={v} label={labels[i]!} />
            <span className="text-xs text-muted-foreground">{sideNames[i]}</span>
          </div>
        ))}
      </div>
      <span
        data-parallax={verdict.clear ? "none" : "seen"}
        className={
          verdict.clear
            ? "self-start border border-ok px-2 py-0.5 text-xs text-ok"
            : "self-start border border-warn px-2 py-0.5 text-xs text-warn"
        }
      >
        {verdict.text}
      </span>
    </figure>
  );
}
