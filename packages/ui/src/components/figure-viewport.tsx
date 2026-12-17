"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { cn } from "../lib/utils";
import { setFigureColour, storedFigureColour, type FigureColour } from "../materials";

export interface FigureViewportWords {
  /** The group's name for screen readers, with how to use it: "Zoom and pan the apparatus…". */
  readonly label: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly fit: string;
  /**
   * The button's words name the view it switches to: "Line drawing" while the figure is in real
   * colour, "Real colour" while the line drawing shows. The words carry the state, so the button
   * is not also a pressed toggle (a pressed button keeps one name).
   */
  readonly lineDrawing: string;
  readonly realColour: string;
  /** The step camera's buttons, where the view has one (`camera`). */
  readonly replay?: string;
  readonly pause?: string;
  readonly carryOn?: string;
  readonly keys?: string;
}

/**
 * The step camera (StepCamera board, approved by Mortey on 17 December 2026): as a step opens the
 * view eases to the parts the step is about and dims the rest, and Replay this step (or R) moves
 * it there again from the whole bench. With reduced motion it jumps.
 */
export interface FigureCamera {
  /** The parts to frame, by their data-part names; none is the whole bench. */
  readonly frame: readonly string[];
  /** Changes as a step opens: the view moves to the frame again. */
  readonly step: string;
  /** What the view shows, said above it: "Step 5, Measure: the meters and the jockey". */
  readonly caption: string;
  /** Said while the move is replayed. */
  readonly replaying: string;
  /** The keys, shown under the view when the Keys button is pressed. */
  readonly keys?: ReactNode;
}

export interface FigureViewportProps {
  readonly children: ReactNode;
  readonly words: FigureViewportWords;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly camera?: FigureCamera;
}

const MIN = 1;
const MAX = 4;
const STEP = 1.5;

/** Pointer-downs on these work the apparatus, not the view: a drag there never pans. */
const WORKS_THE_APPARATUS = 'button, a, input, select, textarea, [role="slider"], [data-no-pan]';

interface View {
  s: number;
  x: number;
  y: number;
}

/**
 * The apparatus in a view that zooms and pans (Mortey, 10 December 2026: "zoom in on stuff"),
 * with the switch between real colour and the line drawing. Zoom with the buttons, Ctrl or ⌘ and
 * the wheel, a trackpad or touch pinch, or + and − with the view focused; pan by dragging a part
 * of the view that is not a control (anywhere with Shift or the middle button, with two fingers,
 * or the arrow keys); Fit or 0 shows it
 * all again. The figure is vector, so it stays sharp at every zoom, and every reading inside it
 * is unchanged: parts are found by their place on screen, which the transform keeps true.
 */
const HOME: View = { s: 1, x: 0, y: 0 };
const EASE_MS = 900;
type Hole = { x: number; y: number; w: number; h: number };
type Move = {
  from: View;
  to: View;
  d0: number;
  d1: number;
  t: number;
  last: number;
  paused: boolean;
};

export function FigureViewport({ children, words, className, style, camera }: FigureViewportProps) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [view, setViewNow] = useState<View>(HOME);
  // The step camera: the frame's box in the layer's own pixels, how dim the rest is (0 to 1), and
  // the move under way.
  const [hole, setHole] = useState<Hole>();
  const [dim, setDim] = useState(0);
  const [cam, setCam] = useState<"idle" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(1);
  const [replays, setReplays] = useState(0);
  const [keysOpen, setKeysOpen] = useState(false);
  const move = useRef<Move | null>(null);
  const raf = useRef(0);
  const now = useRef({ view, dim });
  now.current = { view, dim };
  const stopMove = () => {
    cancelAnimationFrame(raf.current);
    move.current = null;
    setCam("idle");
  };
  // Any move of the student's own stops the camera's.
  const setView: typeof setViewNow = (v) => {
    if (move.current) stopMove();
    setViewNow(v);
  };
  const [colour, setColour] = useState<FigureColour>("real");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x: number; y: number; d: number; view: View } | null>(null);

  useEffect(() => setColour(storedFigureColour()), []);

  /** Keeps the zoomed figure covering the view: no empty band can be dragged in. */
  const clamp = useCallback((v: View): View => {
    const el = box.current;
    if (!el) return v;
    const s = Math.min(MAX, Math.max(MIN, v.s));
    const w = el.clientWidth;
    const h = el.clientHeight;
    return {
      s,
      x: Math.min(0, Math.max(w - w * s, v.x)),
      y: Math.min(0, Math.max(h - h * s, v.y)),
    };
  }, []);

  /** Zooms by `factor` keeping the point (px, py) in the view where it is. */
  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number) =>
      setView((v) => {
        const el = box.current;
        const cx = px ?? (el ? el.clientWidth / 2 : 0);
        const cy = py ?? (el ? el.clientHeight / 2 : 0);
        const s = Math.min(MAX, Math.max(MIN, v.s * factor));
        const k = s / v.s;
        return clamp({ s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
      }),
    [clamp],
  );

  // Ctrl or ⌘ with the wheel, and a trackpad pinch (which the browser sends as Ctrl + wheel), zoom
  // at the pointer. A plain wheel still scrolls the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const begin = () => {
    const pts = [...pointers.current.values()];
    if (!pts.length) return void (gesture.current = null);
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const d = pts.length > 1 ? Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y) : 0;
    gesture.current = { x: cx, y: cy, d, view };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    const second = pointers.current.size === 1 && e.pointerType === "touch";
    // One pointer pans only when zoomed in and not on something that works the apparatus; a
    // second finger always joins the gesture, to pinch or pan.
    // Shift-drag or the middle button pans anywhere, even over a part that is itself dragged.
    const forced = e.shiftKey || e.button === 1;
    if (!second && (view.s === 1 || (!forced && target.closest(WORKS_THE_APPARATUS)))) return;
    if (forced) e.preventDefault();
    pointers.current.set(e.pointerId, local(e));
    e.currentTarget.setPointerCapture(e.pointerId);
    begin();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, local(e));
    const g = gesture.current;
    if (!g) return;
    const pts = [...pointers.current.values()];
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    let s = g.view.s;
    if (pts.length > 1 && g.d > 0) {
      const d = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      s = Math.min(MAX, Math.max(MIN, g.view.s * (d / g.d)));
    }
    const k = s / g.view.s;
    setView(clamp({ s, x: cx - (g.x - g.view.x) * k, y: cy - (g.y - g.view.y) * k }));
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    begin();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const step = 40;
    const pan: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (e.key === "+" || e.key === "=") zoomAt(STEP);
    else if (e.key === "-" || e.key === "_") zoomAt(1 / STEP);
    else if (e.key === "0") showAll();
    else if (pan[e.key] && view.s > 1) {
      const [dx, dy] = pan[e.key]!;
      setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
    } else return;
    e.preventDefault();
  };

  const showAll = () => {
    setView(HOME);
    setDim(0);
  };

  // The frame, found on screen: the box round every drawn part it names, in the layer's own
  // pixels, and the view that shows it all as large as it fits.
  const frameView = useCallback((): { v: View; hole: Hole } | undefined => {
    const el = box.current;
    const lay = layer.current;
    if (!el || !lay || !camera?.frame.length) return;
    const v = now.current.view;
    const o = el.getBoundingClientRect();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const part of camera.frame)
      for (const n of lay.querySelectorAll(`[data-part="${part}"]`)) {
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        x0 = Math.min(x0, (r.left - o.left - v.x) / v.s);
        y0 = Math.min(y0, (r.top - o.top - v.y) / v.s);
        x1 = Math.max(x1, (r.right - o.left - v.x) / v.s);
        y1 = Math.max(y1, (r.bottom - o.top - v.y) / v.s);
      }
    if (x0 === Infinity) return;
    const pad = 12;
    const h: Hole = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
    const s = Math.min(MAX, Math.max(MIN, Math.min(el.clientWidth / h.w, el.clientHeight / h.h)));
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2;
    return {
      v: clamp({ s, x: el.clientWidth / 2 - s * cx, y: el.clientHeight / 2 - s * cy }),
      hole: h,
    };
  }, [camera?.frame, clamp]);

  // Eases the view from one place to another (dimming the rest from d0 to d1); with reduced
  // motion it jumps there.
  const run = useCallback((from: View, to: View, d0: number, d1: number) => {
    cancelAnimationFrame(raf.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      move.current = null;
      setViewNow(to);
      setDim(d1);
      setProgress(1);
      setCam("idle");
      return;
    }
    const m: Move = { from, to, d0, d1, t: 0, last: performance.now(), paused: false };
    move.current = m;
    setCam("playing");
    const tick = (at: number) => {
      if (!m.paused) m.t = Math.min(1, m.t + (at - m.last) / EASE_MS);
      m.last = at;
      const k = 1 - (1 - m.t) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * k;
      setViewNow({ s: mix(from.s, to.s), x: mix(from.x, to.x), y: mix(from.y, to.y) });
      setDim(mix(d0, d1));
      setProgress(m.t);
      if (m.t < 1) raf.current = requestAnimationFrame(tick);
      else {
        move.current = null;
        setCam("idle");
      }
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  // As a step opens, and on Replay, the view moves to the step's frame: on Replay from the whole
  // bench. A frame of no parts is the whole bench.
  const replayed = useRef(replays);
  const step = camera?.step;
  useEffect(() => {
    if (step === undefined) return;
    const id = requestAnimationFrame(() => {
      const again = replayed.current !== replays;
      replayed.current = replays;
      const f = frameView();
      setHole(f?.hole);
      const from = again ? { v: HOME, d: 0 } : { v: now.current.view, d: now.current.dim };
      run(from.v, f?.v ?? HOME, from.d, f ? 1 : 0);
    });
    return () => {
      cancelAnimationFrame(id);
      cancelAnimationFrame(raf.current);
    };
    // The frame is found again only when the step opens or is replayed, not as parts move.
  }, [step, replays]);

  // Replay, or pause and carry on while it plays.
  const replayOrPause = useCallback(() => {
    const m = move.current;
    if (!m) return setReplays((n) => n + 1);
    m.paused = !m.paused;
    setCam(m.paused ? "paused" : "playing");
  }, []);
  // R replays and Space pauses the move, anywhere but a box the student is typing in.
  useEffect(() => {
    if (step === undefined) return;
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
  }, [step, replayOrPause]);

  const toggleColour = () => {
    const next: FigureColour = colour === "line" ? "real" : "line";
    setFigureColour(next);
    setColour(next);
  };

  const button =
    "flex h-8 min-w-8 items-center justify-center border border-border bg-background/90 px-2 text-sm text-foreground backdrop-blur-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-40";

  const framed = camera && hole && dim > 0;
  return (
    <div style={style} className={cn("flex flex-col gap-1.5", className)}>
      {camera && (
        <div aria-live="polite" className="flex flex-col gap-1.5 text-sm">
          <span>{cam === "idle" ? camera.caption : camera.replaying}</span>
          {cam !== "idle" && (
            <span className="h-0.5 bg-border" aria-hidden>
              <span className="block h-0.5 bg-foreground" style={{ width: `${progress * 100}%` }} />
            </span>
          )}
        </div>
      )}
      <div
        ref={box}
        role="group"
        aria-label={words.label}
        tabIndex={0}
        data-zoom={view.s.toFixed(2)}
        data-frame={framed ? step : undefined}
        data-camera={camera ? cam : undefined}
        className={cn(
          "relative overflow-hidden outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring",
          view.s > 1 ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        <div
          ref={layer}
          className={cn(
            "relative origin-top-left",
            !move.current &&
              "transition-transform duration-200 ease-out motion-reduce:transition-none",
          )}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
        >
          {children}
          {framed && hole && (
            // The rest of the bench, dimmed, not switched off: clicks pass through to it.
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full"
              style={{ opacity: dim }}
            >
              <path
                fillRule="evenodd"
                className="fill-background"
                fillOpacity={0.62}
                d={`M-9999-9999H9999V9999H-9999Z M${hole.x} ${hole.y}v${hole.h}h${hole.w}v${-hole.h}Z`}
              />
            </svg>
          )}
        </div>
      </div>
      {/* The controls sit in their own row under the view, never over the apparatus: a button
          there would cover a part, a slot or the lab's own controls. */}
      <div data-viewport-controls className="flex flex-wrap justify-end gap-1">
        {camera && words.replay && (
          <>
            <button
              type="button"
              className={cn(button, "gap-1.5", cam !== "idle" && "bg-foreground text-background")}
              aria-keyshortcuts="R"
              data-replay
              onClick={replayOrPause}
            >
              {cam === "playing" ? words.pause : cam === "paused" ? words.carryOn : words.replay}
            </button>
            {camera.keys && (
              <button
                type="button"
                className={cn(
                  button,
                  "hidden md:flex",
                  keysOpen && "bg-foreground text-background",
                )}
                aria-expanded={keysOpen}
                onClick={() => setKeysOpen((o) => !o)}
              >
                {words.keys}
              </button>
            )}
            <span className="flex-1" />
          </>
        )}
        <button
          type="button"
          className={button}
          aria-label={words.zoomOut}
          disabled={view.s <= MIN}
          onClick={() => zoomAt(1 / STEP)}
        >
          −
        </button>
        <button
          type="button"
          className={cn(button, "font-mono tabular-nums")}
          // The name starts with what the button shows (WCAG 2.5.3): "100%, show it all".
          aria-label={`${Math.round(view.s * 100)}%, ${words.fit.toLowerCase()}`}
          onClick={showAll}
        >
          {Math.round(view.s * 100)}%
        </button>
        <button
          type="button"
          className={button}
          aria-label={words.zoomIn}
          disabled={view.s >= MAX}
          onClick={() => zoomAt(STEP)}
        >
          +
        </button>
        <button type="button" className={button} data-figure-colour={colour} onClick={toggleColour}>
          {colour === "line" ? words.realColour : words.lineDrawing}
        </button>
      </div>
      {keysOpen && camera?.keys}
    </div>
  );
}
