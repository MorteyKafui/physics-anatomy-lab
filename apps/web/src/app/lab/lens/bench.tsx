"use client";

// The lens bench, loaded the first time a step shows it (the shelf does not), so the lab stays
// inside its JavaScript budget. Shared by both lens experiments.

import {
  closeUpViewBox,
  LENS_VIEWBOX,
  LensFigure,
  markAt,
  scalePoint,
  ScreenCard,
  type LensFigureProps,
  type LensHolder,
} from "@pa/apparatus/converging-lens-figure";
import { EyeView } from "@pa/apparatus/optical-bench";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { BENCH_SHAPES } from "../bench-shapes";
import { BENCH_FIT, BenchView, benchShape } from "../bench-view";

const V = LENS_VIEWBOX;
/**
 * Narrower than this (px), the workspace slides instead of shrinking the bench: below it the
 * holders' handles would come closer than a fingertip, and the scale could not be read.
 */
const MIN_BENCH = BENCH_SHAPES.lens.least;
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
}: {
  figure: LensFigureProps;
  /** The holders the student can move here, with their handles. */
  movable?: readonly LensHolder[];
  /** The holder the coach points to next: marked as the current step. */
  cue?: LensHolder | undefined;
  onMove?: (holder: LensHolder, m: number) => void | Promise<unknown>;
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
  // Before the first paint, so the slider's row is there with the bench and pushes nothing down.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const at = { ...figure.at, ...(drag ? { [drag.holder]: drag.m } : {}) };
  // A drag is under way: focusing the handle it started on does not scroll the bench under it.
  const dragging = useRef(false);
  /**
   * Drag a holder along the bench. Only the pointer's movement across the screen counts: the
   * bench runs diagonally in the drawing, and projecting the whole pointer onto it made every
   * small up-and-down of the hand slide the holder back and forth. The holder follows the pointer
   * continuously (at most once a frame), and its place snaps to the rule's millimetre on release.
   */
  const startDrag = (h: LensHolder, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !onMove) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = at[h] ?? 0;
    const startX = e.clientX;
    // Drawing units across the screen for one metre along the bench.
    const perMetre = scalePoint(1).x - scalePoint(0).x;
    let last = from;
    let frame = 0;
    const move = (ev: PointerEvent) => {
      const width = box.current?.getBoundingClientRect().width || 1;
      const metres = (((ev.clientX - startX) / width) * V.width) / perMetre;
      last = Math.min(0.99, Math.max(0.01, from + metres));
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          setDrag({ holder: h, m: last });
        });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      cancelAnimationFrame(frame);
      dragging.current = false;
      const snapped = mm(last);
      // The dragged place is shown until the bench has the snapped one, so nothing jumps back.
      if (Math.abs(snapped - from) >= 0.0005) {
        setDrag({ holder: h, m: snapped });
        void Promise.resolve(onMove(h, snapped)).finally(() => setDrag(undefined));
      } else setDrag(undefined);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  // On a phone the bench slides sideways: the holder the coach lights is slid into the middle, so
  // the next thing to move is never out of sight.
  useEffect(() => {
    const strip = scroller.current;
    if (!cue || !strip || strip.scrollWidth <= strip.clientWidth) return;
    const handle = strip.querySelector<HTMLElement>(`[data-holder-handle="${cue}"]`);
    if (handle) strip.scrollTo({ left: handle.offsetLeft - strip.clientWidth / 2 });
  }, [cue]);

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
    <div className="flex w-full flex-col gap-1.5 md:contents">
      <BenchView>
        <div
          ref={scroller}
          data-workspace
          {...(slide.max > 0
            ? { tabIndex: 0, role: "region", "aria-label": t("experiments.lens.workspace.label") }
            : {})}
          onScroll={measure}
          className="w-full touch-pan-x touch-pan-y overflow-x-auto scroll-smooth overscroll-x-contain [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-ring md:flex md:h-full md:items-center md:justify-center-safe md:overflow-y-hidden"
        >
          <div
            ref={box}
            className={cn("relative", BENCH_FIT)}
            style={{
              minWidth: MIN_BENCH,
              aspectRatio: `${V.width} / ${V.height}`,
              ...benchShape(V),
            }}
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
                  onFocus={(e) => {
                    // A keyboard focus brings the handle into view; a press to drag does not, or
                    // the bench would slide away under the pointer.
                    if (!dragging.current)
                      e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                  }}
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
      </BenchView>
      {slide.max > 0 && (
        // Above the zoom buttons, which have the corner under it.
        <label className="flex items-center gap-3 text-sm text-muted-foreground md:absolute md:bottom-16 md:left-4 md:z-10 md:w-64 md:bg-background/90 md:px-2">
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
            className="h-6 min-w-0 flex-1 accent-[var(--pa-accent)]"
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
  /** Whether there is parallax: left out in an exam, where that is the candidate's to judge. */
  verdict?: { text: string; clear: boolean };
}) {
  return (
    <figure data-close-up="eye" className="flex flex-col gap-2 border border-border bg-surface p-3">
      <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>
      <div className="flex justify-between gap-2">
        {views.map((v, i) => (
          <div
            key={i}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 [&>svg]:h-auto [&>svg]:w-full"
          >
            <EyeView apart={v} label={labels[i]!} />
            <span className="text-xs text-muted-foreground">{sideNames[i]}</span>
          </div>
        ))}
      </div>
      {verdict && (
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
      )}
    </figure>
  );
}
