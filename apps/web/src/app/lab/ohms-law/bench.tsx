"use client";

// The Ohm's law bench, loaded the first time a step shows it (the Question step does not), so
// the lab stays inside its JavaScript budget.

import {
  dialViewBox,
  OHMS_LAW_LAB_VIEWBOX,
  OhmsLawFigure,
  terminalAt,
  type OhmsLawFigureProps,
} from "@pa/apparatus/ohms-law-figure";
import { TERMINALS, type Terminal } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

const V = OHMS_LAW_LAB_VIEWBOX;
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
  realColour: t("figure.view.real"),
};
/**
 * Narrower than this (px), the workspace slides instead of shrinking the bench: below it two
 * terminals' 24 px buttons would come closer than a fingertip (they are at least 38 drawing
 * units apart). The dials are read in their close-ups, so the bench need not be wider.
 */
const MIN_BENCH = 480;
const terminalName = (x: Terminal) => t(`experiments.ohms-law.terminals.${x}` as MessageKey);

/**
 * The bench in a view that zooms and pans, in real colour (the line drawing a switch away), with
 * a real button over every terminal while wiring: tap, click or Enter to choose one and then
 * another, or drag from one to the other.
 */
export function OhmsLawBenchStage({
  figure,
  wiring,
  chosen,
  cue,
  onChoose,
  onJoin,
  onCancel,
  reserve = 250,
}: {
  figure: OhmsLawFigureProps;
  /** Show the terminals as buttons. */
  wiring: boolean;
  /** The terminal chosen as a lead's first end. */
  chosen: Terminal | undefined;
  /** The terminal the coach points to next (Auto, or Show me): marked as the current step. */
  cue?: Terminal | undefined;
  onChoose: (t: Terminal) => void;
  onJoin: (a: Terminal, b: Terminal) => void;
  onCancel: () => void;
  /** Height of the screen (px) the rest of the lab takes, so the bench and what is under it fit. */
  reserve?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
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
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ from: Terminal; to: { x: number; y: number } }>();
  const jockey = figure.jockey ?? { at: 0.5, pressed: false };
  const length = figure.wireLength ?? 1;

  const toDrawing = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: V.x + ((clientX - r.left) / r.width) * V.width,
      y: V.y + ((clientY - r.top) / r.height) * V.height,
    };
  };
  const startDrag = (x: Terminal, e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    dragged.current = false;
    const origin = { x: e.clientX, y: e.clientY };
    const move = (ev: PointerEvent) => {
      if (!dragged.current && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 6) return;
      dragged.current = true;
      setDrag({ from: x, to: toDrawing(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (dragged.current) {
        setDrag(undefined);
        const under = document
          .elementFromPoint(ev.clientX, ev.clientY)
          ?.closest("[data-terminal-button]");
        const target = under?.getAttribute("data-terminal-button") as Terminal | null;
        if (target && target !== x) onJoin(x, target);
        // The click that follows a drag is not a choice.
        setTimeout(() => (dragged.current = false), 0);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div
      className="flex w-full flex-col gap-1.5"
      style={{
        maxWidth: `min(960px, max(320px, calc((100dvh - ${reserve}px) * ${V.width / V.height})))`,
      }}
    >
      <FigureViewport words={VIEW_WORDS} className="w-full">
        {/* The workspace: never cropped. Narrower than a readable bench, it slides sideways
            (a swipe, the scroll bar or the slider below), so no part of the apparatus is cut off. */}
        <div
          ref={scroller}
          data-workspace
          // When it slides, the keyboard can slide it too: focus it and use the arrow keys.
          {...(slide.max > 0
            ? {
                tabIndex: 0,
                role: "region",
                "aria-label": t("experiments.ohms-law.workspace.label"),
              }
            : {})}
          onScroll={measure}
          className="w-full touch-pan-x touch-pan-y overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring overscroll-x-contain scroll-smooth [scrollbar-width:thin]"
        >
          <div
            ref={box}
            className="relative w-full"
            style={{ minWidth: MIN_BENCH, aspectRatio: `${V.width} / ${V.height}` }}
          >
            <OhmsLawFigure
              {...figure}
              {...(drag ? { pending: drag } : {})}
              className="absolute inset-0 block size-full"
            />
            {wiring &&
              TERMINALS.map((x) => {
                const p = terminalAt(x, jockey, length);
                return (
                  <button
                    key={x}
                    type="button"
                    data-terminal-button={x}
                    aria-label={terminalName(x)}
                    aria-pressed={chosen === x}
                    aria-current={cue === x ? "step" : undefined}
                    onPointerDown={(e) => startDrag(x, e)}
                    onClick={() => {
                      if (!dragged.current) onChoose(x);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") onCancel();
                    }}
                    onFocus={(e) =>
                      // A terminal reached with the keyboard slides into view.
                      e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
                    }
                    className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 touch-none focus-visible:outline-2 focus-visible:outline-ring"
                    style={{
                      left: `${((p.x - V.x) / V.width) * 100}%`,
                      top: `${((p.y - V.y) / V.height) * 100}%`,
                      // At least 24 px to tap (WCAG 2.2 target size): the bench is never drawn
                      // narrower than MIN_BENCH, so two buttons never overlap, even on a phone.
                      width: "clamp(24px, 3.2%, 40px)",
                    }}
                  />
                );
              })}
          </div>
        </div>
      </FigureViewport>
      {slide.max > 0 && (
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="shrink-0">{t("experiments.ohms-law.workspace.slide")}</span>
          <input
            type="range"
            data-workspace-slider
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
 * The two meters' dials close up, as a student leans in to read them: the same drawing, the
 * same needles, large enough to read to a division on any screen.
 */
export function MeterDials({
  ammeter,
  voltmeter,
  captions,
  className,
}: {
  className?: string;
  /** Each needle, as a fraction of full scale. */
  ammeter: number;
  voltmeter: number;
  captions: Record<"ammeter" | "voltmeter", string>;
}) {
  return (
    <div
      data-tour="dials"
      className={`grid w-full max-w-[560px] grid-cols-2 gap-3 ${className ?? ""}`}
    >
      {(["ammeter", "voltmeter"] as const).map((m) => (
        <figure
          key={m}
          data-dial={m}
          className="flex flex-col gap-1 overflow-hidden border border-border bg-surface p-1.5"
        >
          <OhmsLawFigure
            viewBox={dialViewBox(m)}
            parts={[m]}
            ammeter={ammeter}
            voltmeter={voltmeter}
            label={captions[m]}
            // The kit draws past an svg's box; a close-up shows its dial and nothing round it.
            className="w-full overflow-hidden!"
          />
          <figcaption className="px-1 text-xs text-muted-foreground">{captions[m]}</figcaption>
        </figure>
      ))}
    </div>
  );
}
