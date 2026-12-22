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
import { Tip } from "./tip";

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
}

export interface FigureViewportProps {
  readonly children: ReactNode;
  readonly words: FigureViewportWords;
  readonly className?: string;
  readonly style?: CSSProperties;
  /**
   * For a caller that moves the view itself (the step camera, step-camera.tsx): the view it holds,
   * where each of the student's changes goes, and its own buttons for the controls row.
   */
  readonly view?: View;
  readonly onView?: (v: View) => void;
  readonly controls?: ReactNode;
  /**
   * Drawn over the view, not zoomed with it, so it stays sharp at every zoom: the pins of the
   * right and wrong labels (GoodBadLabels board). Clicks pass through it to the apparatus.
   */
  readonly overlay?: ReactNode;
}

const MIN = 1;
const MAX = 4;
const STEP = 1.5;

/** Pointer-downs on these work the apparatus, not the view: a drag there never pans. */
const WORKS_THE_APPARATUS = 'button, a, input, select, textarea, [role="slider"], [data-no-pan]';

/** The zoom (1 to 4) and the pan, in pixels, of the figure in the view. */
export interface View {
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
export function FigureViewport({
  children,
  words,
  className,
  style,
  view: held,
  onView,
  controls,
  overlay,
}: FigureViewportProps) {
  const box = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<View>({ s: 1, x: 0, y: 0 });
  const view = held ?? own;
  const now = useRef(view);
  now.current = view;
  const setView = (u: View | ((v: View) => View)) => {
    now.current = typeof u === "function" ? u(now.current) : u;
    (onView ?? setOwn)(now.current);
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
    else if (e.key === "0") setView({ s: 1, x: 0, y: 0 });
    else if (pan[e.key] && view.s > 1) {
      const [dx, dy] = pan[e.key]!;
      setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
    } else return;
    e.preventDefault();
  };

  const toggleColour = () => {
    const next: FigureColour = colour === "line" ? "real" : "line";
    setFigureColour(next);
    setColour(next);
  };

  const button =
    "flex h-8 min-w-8 items-center justify-center border border-border bg-background/90 px-2 text-sm text-foreground backdrop-blur-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-40";

  return (
    <div style={style} className={cn("flex flex-col gap-1.5", className)}>
      <div
        ref={box}
        role="group"
        aria-label={words.label}
        tabIndex={0}
        data-zoom={view.s.toFixed(2)}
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
          className="origin-top-left transition-transform duration-200 ease-out motion-reduce:transition-none"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
        >
          {children}
        </div>
        {overlay}
      </div>
      {/* The controls sit in their own row under the view, never over the apparatus: a button
          there would cover a part, a slot or the lab's own controls. */}
      <div data-viewport-controls className="flex flex-wrap justify-end gap-1">
        {controls}
        <Tip side="top" name={words.zoomOut} keys="−">
          <button
            type="button"
            className={button}
            aria-label={words.zoomOut}
            disabled={view.s <= MIN}
            onClick={() => zoomAt(1 / STEP)}
          >
            −
          </button>
        </Tip>
        <Tip side="top" name={words.fit} keys="0">
          <button
            type="button"
            className={cn(button, "font-mono tabular-nums")}
            // The name starts with what the button shows (WCAG 2.5.3): "100%, show it all".
            aria-label={`${Math.round(view.s * 100)}%, ${words.fit.toLowerCase()}`}
            onClick={() => setView({ s: 1, x: 0, y: 0 })}
          >
            {Math.round(view.s * 100)}%
          </button>
        </Tip>
        <Tip side="top" name={words.zoomIn} keys="+">
          <button
            type="button"
            className={button}
            aria-label={words.zoomIn}
            disabled={view.s >= MAX}
            onClick={() => zoomAt(STEP)}
          >
            +
          </button>
        </Tip>
        <button type="button" className={button} data-figure-colour={colour} onClick={toggleColour}>
          {colour === "line" ? words.realColour : words.lineDrawing}
        </button>
      </div>
    </div>
  );
}
