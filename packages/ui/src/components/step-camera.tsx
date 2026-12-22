"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "../lib/utils";
import { FigureViewport, type FigureViewportProps, type View } from "./figure-viewport";
import { Tip } from "./tip";

export interface StepCameraWords {
  readonly replay: string;
  readonly pause: string;
  readonly carryOn: string;
  readonly keys: string;
  /** What a press on Replay and on Keys does, for their tips. */
  readonly replayDoes: string;
  readonly keysDoes: string;
}

/**
 * What the step camera shows for the step that is open (StepCamera board, approved by Mortey on
 * 17 December 2026).
 */
export interface FigureCamera {
  /** The parts to frame, by the figure's data-part names; none is the whole bench. */
  readonly frame: readonly string[];
  /** Changes as a step opens: the view moves to the frame again. */
  readonly step: string;
  /** What the view shows, said above it: "Step 5, Measure: the meters and the jockey". */
  readonly caption: string;
  /** Said while the move is replayed. */
  readonly replaying: string;
  /** The keys, shown under the view when the Keys button is pressed. */
  readonly keys?: ReactNode;
  readonly words: StepCameraWords;
}

type Hole = { x: number; y: number; w: number; h: number };
type Move = { t: number; last: number; paused: boolean; raf: number };

const HOME: View = { s: 1, x: 0, y: 0 };
const EASE_MS = 900;

/** The frame: the box round every drawn part it names, in the moving layer's own pixels. */
function findHole(box: HTMLElement, layer: HTMLElement, v: View, parts: readonly string[]) {
  const o = box.getBoundingClientRect();
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const part of parts)
    for (const n of layer.querySelectorAll(`[data-part="${part}"]`)) {
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      x0 = Math.min(x0, (r.left - o.left - v.x) / v.s);
      y0 = Math.min(y0, (r.top - o.top - v.y) / v.s);
      x1 = Math.max(x1, (r.right - o.left - v.x) / v.s);
      y1 = Math.max(y1, (r.bottom - o.top - v.y) / v.s);
    }
  if (x0 === Infinity) return;
  const pad = 12;
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
}

/**
 * On a phone a wide bench sits in a strip that slides (data-workspace), so the parts to frame may
 * be out of sight: slide them to the middle of it first.
 */
function slideTo(layer: HTMLElement, v: View, parts: readonly string[]) {
  const strip = layer.querySelector<HTMLElement>("[data-workspace]");
  if (!strip || strip.scrollWidth <= strip.clientWidth) return;
  const f = findHole(strip, layer, { s: v.s, x: 0, y: 0 }, parts);
  if (!f) return;
  strip.scrollTo({
    left: strip.scrollLeft + f.x + f.w / 2 - strip.clientWidth / 2,
    behavior: "instant",
  });
}

/** The view that shows the frame as large as it fits (zoom 1 to 4), never past the figure's edge. */
function viewOf(box: HTMLElement, f: Hole): View {
  const w = box.clientWidth;
  const h = box.clientHeight;
  const s = Math.min(4, Math.max(1, Math.min(w / f.w, h / f.h)));
  const fit = (c: number, size: number) => Math.min(0, Math.max(size - size * s, size / 2 - s * c));
  return { s, x: fit(f.x + f.w / 2, w), y: fit(f.y + f.h / 2, h) };
}

/**
 * The bench view that follows the step (StepCamera board): as a step opens it eases, in 0.9 s, to
 * the parts the step is about and dims the rest, which still works; Replay this step (or R) moves
 * it there again from the whole bench, and Space or Pause holds it. With reduced motion it jumps.
 * Any zoom or pan of the student's own stops the move, and showing it all (100%) lifts the dimming.
 */
export function StepCameraViewport({
  camera,
  children,
  className,
  style,
  words: viewWords,
  overlay,
}: Omit<FigureViewportProps, "view" | "onView" | "controls"> & { camera: FigureCamera }) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(HOME);
  const [hole, setHole] = useState<Hole>();
  const [dim, setDim] = useState(0);
  const [cam, setCam] = useState<"idle" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(1);
  const [replays, setReplays] = useState(0);
  const [keysOpen, setKeysOpen] = useState(false);
  const move = useRef<Move>(undefined);
  const now = useRef({ view, dim });
  now.current = { view, dim };

  const stop = () => {
    if (move.current) cancelAnimationFrame(move.current.raf);
    move.current = undefined;
    setCam("idle");
  };
  // The student's own zoom or pan: it stops the move; showing it all lifts the dimming.
  const onView = (v: View) => {
    stop();
    setView(v);
    if (v.s === 1) setDim(0);
  };

  // As a step opens, and on Replay, the view moves to the step's frame (on Replay from the whole
  // bench). The frame is found again only then, not as parts move.
  const replayed = useRef(replays);
  const { step, frame } = camera;
  useEffect(() => {
    const again = replayed.current !== replays;
    replayed.current = replays;
    const id = requestAnimationFrame(() => {
      // The view's box, and the layer in it that zooms and pans (figure-viewport.tsx).
      const el = root.current?.querySelector<HTMLElement>("[data-zoom]");
      const lay = el?.firstElementChild as HTMLElement | null | undefined;
      if (!el || !lay) return;
      if (frame.length) slideTo(lay, now.current.view, frame);
      const f = frame.length ? findHole(el, lay, now.current.view, frame) : undefined;
      setHole(f);
      const [from, d0] = again ? [HOME, 0] : [now.current.view, now.current.dim];
      const to = f ? viewOf(el, f) : HOME;
      const d1 = f ? 1 : 0;
      const show = (t: number) => {
        const k = 1 - (1 - t) ** 3;
        const mix = (a: number, b: number) => a + (b - a) * k;
        setView({ s: mix(from.s, to.s), x: mix(from.x, to.x), y: mix(from.y, to.y) });
        setDim(mix(d0, d1));
        setProgress(t);
      };
      stop();
      // Already there (the whole bench, from the whole bench): nothing to move.
      const still = from.s === to.s && from.x === to.x && from.y === to.y && d0 === d1;
      if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) return show(1);
      const m: Move = { t: 0, last: performance.now(), paused: false, raf: 0 };
      const tick = (at: number) => {
        // A frame's time can be a little before the move began: never step backwards.
        if (!m.paused) m.t = Math.min(1, m.t + Math.max(0, at - m.last) / EASE_MS);
        m.last = at;
        show(m.t);
        if (m.t < 1) m.raf = requestAnimationFrame(tick);
        else stop();
      };
      move.current = m;
      setCam("playing");
      m.raf = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      if (move.current) cancelAnimationFrame(move.current.raf);
    };
  }, [step, frame, replays]);

  // Replay, or pause and carry on while it plays.
  const replayOrPause = useCallback(() => {
    const m = move.current;
    if (!m) return setReplays((n) => n + 1);
    m.paused = !m.paused;
    setCam(m.paused ? "paused" : "playing");
  }, []);
  // R replays and Space pauses the move, anywhere but a box the student is typing in.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as Element;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        el.closest?.("input, select, textarea, [contenteditable]")
      )
        return;
      if (e.key === "r" || e.key === "R") setReplays((n) => n + 1);
      else if (e.key === " " && move.current && !el.closest?.("button, a")) replayOrPause();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [replayOrPause]);

  const framed = hole && dim > 0 ? hole : undefined;
  // Lit, it stays lit under the pointer: the plain hover would put black words on a black button.
  const lit = "bg-foreground text-background hover:bg-soft hover:text-background";
  const button =
    "flex h-8 items-center border border-border bg-background/90 px-2 text-sm text-foreground hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  const { words } = camera;
  return (
    <div
      ref={root}
      style={style}
      className={cn(
        "flex flex-col gap-1.5",
        // The camera moves the view a frame at a time: the view's own easing would lag behind it.
        cam === "playing" && "[&_[data-zoom]>div]:transition-none",
        className,
      )}
      data-frame={framed ? step : undefined}
      data-camera={cam}
    >
      <div aria-live="polite" className="flex flex-col gap-1.5 text-sm">
        <span>{cam === "idle" ? camera.caption : camera.replaying}</span>
        {cam !== "idle" && (
          <span className="h-0.5 bg-border" aria-hidden>
            <span className="block h-0.5 bg-foreground" style={{ width: `${progress * 100}%` }} />
          </span>
        )}
      </div>
      <FigureViewport
        words={viewWords}
        view={view}
        onView={onView}
        overlay={overlay}
        controls={
          <>
            <Tip side="top" name={words.replay} does={words.replayDoes} keys="R">
              <button
                type="button"
                className={cn(button, cam !== "idle" && lit)}
                aria-keyshortcuts="R"
                data-replay
                onClick={replayOrPause}
              >
                {cam === "playing" ? words.pause : cam === "paused" ? words.carryOn : words.replay}
              </button>
            </Tip>
            {camera.keys && (
              <Tip side="top" name={words.keys} does={words.keysDoes}>
                <button
                  type="button"
                  className={cn(button, "hidden md:flex", keysOpen && lit)}
                  aria-expanded={keysOpen}
                  onClick={() => setKeysOpen((o) => !o)}
                >
                  {words.keys}
                </button>
              </Tip>
            )}
            <span className="flex-1" />
          </>
        }
      >
        {children}
        {framed && (
          // The rest of the bench, dimmed, not switched off: clicks pass through to it.
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
            style={{ opacity: dim }}
          >
            <path
              fillRule="evenodd"
              className="fill-background"
              fillOpacity={0.62}
              d={`M-9999-9999H9999V9999H-9999Z M${framed.x} ${framed.y}v${framed.h}h${framed.w}v${-framed.h}Z`}
            />
          </svg>
        )}
      </FigureViewport>
      {keysOpen && camera.keys}
    </div>
  );
}
