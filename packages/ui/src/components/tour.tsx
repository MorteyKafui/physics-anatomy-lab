"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

/**
 * A first-run tour (design/mockups/Tour.dc.html): the screen dims, a spotlight outlines one part
 * at a time, and a light card beside it says what the part is for. Skippable, with Back and Next,
 * the arrow keys and Escape. Shared by the lab and the simulation screen; each passes its stops
 * and its words (this package holds no copy). Square corners, tokens only.
 */
export interface TourStop {
  /** A CSS selector for the part to outline. */
  readonly target: string;
  readonly title: string;
  readonly text: string;
}

export interface TourWords {
  /** The dialog's name for a screen reader: "Tour of the simulation screen". */
  readonly label: string;
  /** "Stop 2 of 5". */
  readonly stop: (n: number, count: number) => string;
  readonly skip: string;
  readonly back: string;
  readonly next: string;
  readonly finish: string;
}

export interface TourProps {
  readonly stops: readonly TourStop[];
  readonly words: TourWords;
  /** Called with true when the visitor reaches the end, false when they skip. */
  readonly onClose: (finished: boolean) => void;
  /** Called before each stop is shown, so the screen can open what holds it (a tab, a sheet). */
  readonly onStop?: (index: number, stop: TourStop) => void;
}

const PAD = 6;
const CARD = 360;
const GAP = 14;
const EDGE = 12;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where the card goes: below the part if it fits, else above, else over its middle; on screen. */
export function placeCard(
  part: Box,
  card: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number } {
  const width = Math.min(card.width, view.width - 2 * EDGE);
  const left = Math.min(
    Math.max(EDGE, part.left + part.width / 2 - width / 2),
    view.width - width - EDGE,
  );
  const below = part.top + part.height + PAD + GAP;
  const above = part.top - PAD - GAP - card.height;
  let top: number;
  if (below + card.height <= view.height - EDGE) top = below;
  else if (above >= EDGE) top = above;
  else top = Math.max(EDGE, view.height - card.height - EDGE);
  return { left, top };
}

const stillMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Tour({ stops, words, onClose, onStop }: TourProps) {
  const [index, setIndex] = useState(0);
  const [part, setPart] = useState<Box | null>(null);
  const [cardAt, setCardAt] = useState<{ left: number; top: number }>({ left: EDGE, top: EDGE });
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const heading = useRef(1);
  // The parent's callbacks, kept current without making each stop run again on its renders.
  const calls = useRef({ onClose, onStop });
  useEffect(() => {
    calls.current = { onClose, onStop };
  });
  const stop = stops[index];
  const last = index === stops.length - 1;

  // Focus moves into the tour, and back to where it was when the tour ends.
  useEffect(() => {
    opener.current = document.activeElement;
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  const measure = useCallback(() => {
    if (!stop) return;
    const el = document.querySelector(stop.target);
    if (!el) {
      setPart(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const box = { left: r.left, top: r.top, width: r.width, height: r.height };
    setPart(box);
    const c = card.current;
    setCardAt(
      placeCard(
        box,
        { width: CARD, height: c?.offsetHeight ?? 200 },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    );
  }, [stop]);

  useLayoutEffect(() => {
    if (!stop) return;
    calls.current.onStop?.(index, stop);
    const el = document.querySelector(stop.target);
    el?.scrollIntoView({ block: "nearest", behavior: stillMotion() ? "auto" : "smooth" });
    const frame = requestAnimationFrame(() => {
      // A part that is not on this screen (a panel a phone hides) is skipped, in the direction
      // the visitor is going; at the start, forward.
      if (!document.querySelector(stop.target)) {
        const to = heading.current < 0 && index > 0 ? index - 1 : index + 1;
        if (to >= stops.length) calls.current.onClose(true);
        else setIndex(to);
        return;
      }
      measure();
      next.current?.focus();
    });
    const settle = setTimeout(measure, 400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [index, stop, stops.length, measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [measure]);

  const go = (delta: number) => {
    heading.current = delta;
    const to = index + delta;
    if (to < 0) return;
    if (to >= stops.length) onClose(true);
    else setIndex(to);
  };

  // The tour's keys work wherever focus is: a menu that opened it may hand focus back to its button
  // after the tour has opened, and focus reaches the card a frame late. In the card, its own do.
  const onKeyAway = useRef<(e: KeyboardEvent) => void>(() => {});
  useLayoutEffect(() => {
    onKeyAway.current = (e) => {
      if (card.current?.contains(e.target as Node)) return;
      if (e.key === "Escape") onClose(false);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else return;
      e.preventDefault();
    };
  });
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => onKeyAway.current(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (!stop) return null;
  const motion = stillMotion()
    ? "none"
    : "left .35s cubic-bezier(.2,.8,.2,1), top .35s cubic-bezier(.2,.8,.2,1), width .35s cubic-bezier(.2,.8,.2,1), height .35s cubic-bezier(.2,.8,.2,1)";
  const spot: CSSProperties = part
    ? {
        position: "fixed",
        left: part.left - PAD,
        top: part.top - PAD,
        width: part.width + 2 * PAD,
        height: part.height + 2 * PAD,
        boxShadow: "0 0 0 9999px color-mix(in srgb, var(--pa-ink-1000) 74%, transparent)",
        outline: "2px solid var(--pa-accent)",
        pointerEvents: "none",
        zIndex: 80,
        transition: motion,
      }
    : {
        position: "fixed",
        inset: 0,
        background: "color-mix(in srgb, var(--pa-ink-1000) 74%, transparent)",
        zIndex: 80,
      };
  const button: CSSProperties = {
    height: 34,
    padding: "0 14px",
    borderRadius: 0,
    font: "inherit",
    fontSize: 14,
    cursor: "pointer",
  };
  return (
    <>
      <div aria-hidden="true" data-tour-spot="" style={spot} />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-label={words.label}
        aria-describedby="pa-tour-text"
        data-tour-card=""
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
          else if (e.key === "Escape") onClose(false);
          else if (e.key === "Tab") {
            // Keep focus inside the card while it is open.
            const all = [...(card.current?.querySelectorAll("button") ?? [])];
            const first = all[0];
            const end = all.at(-1);
            if (e.shiftKey && document.activeElement === first) end?.focus();
            else if (!e.shiftKey && document.activeElement === end) first?.focus();
            else return;
          } else return;
          e.preventDefault();
        }}
        style={{
          position: "fixed",
          left: cardAt.left,
          top: cardAt.top,
          width: `min(${CARD}px, calc(100vw - ${2 * EDGE}px))`,
          background: "var(--pa-text)",
          color: "var(--pa-ink-950)",
          padding: 18,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          boxShadow: "0 30px 60px -20px var(--pa-ink-1000)",
          zIndex: 81,
          fontSize: 14,
          lineHeight: 1.45,
          transition: stillMotion()
            ? "none"
            : "left .35s cubic-bezier(.2,.8,.2,1), top .35s cubic-bezier(.2,.8,.2,1)",
        }}
      >
        <span style={{ fontSize: 12, color: "var(--pa-dash-axis)" }}>
          {words.stop(index + 1, stops.length)}
        </span>
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--font-bricolage), sans-serif",
            fontWeight: 700,
            fontSize: 20,
            color: "var(--pa-ink-950)",
          }}
        >
          {stop.title}
        </h2>
        <p id="pa-tour-text" style={{ margin: 0, color: "var(--pa-on-paper-muted)" }}>
          {stop.text}
        </p>
        <span aria-hidden="true" style={{ display: "flex", gap: 4 }}>
          {stops.map((s, i) => (
            <span
              key={s.target}
              style={{
                width: i === index ? 18 : 6,
                height: 6,
                background: i <= index ? "var(--pa-ink-950)" : "var(--pa-text-soft)",
              }}
            />
          ))}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => onClose(false)}
            style={{
              background: "transparent",
              border: 0,
              padding: 0,
              color: "var(--pa-dash-quiet)",
              font: "inherit",
              fontSize: 14,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            {words.skip}
          </button>
          <span style={{ flex: 1 }} />
          {index > 0 ? (
            <button
              type="button"
              onClick={() => go(-1)}
              style={{
                ...button,
                background: "transparent",
                border: "1px solid var(--pa-text-soft)",
                color: "var(--pa-ink-950)",
              }}
            >
              {words.back}
            </button>
          ) : null}
          <button
            ref={next}
            type="button"
            onClick={() => go(1)}
            style={{
              ...button,
              background: "var(--pa-ink-950)",
              border: 0,
              color: "var(--pa-text)",
              fontWeight: 600,
            }}
          >
            {last ? words.finish : words.next}
          </button>
        </span>
      </div>
    </>
  );
}

/**
 * Whether a first-run tour has been offered on this device, and a way to record that it has.
 * Remembered in this browser only; nothing is sent anywhere.
 */
export function useFirstRun(key: string): [seen: boolean | null, markSeen: () => void] {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setSeen(window.localStorage.getItem(key) === "1");
    } catch {
      setSeen(true);
    }
  }, [key]);
  const markSeen = useCallback(() => {
    setSeen(true);
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // Private mode: the offer comes back next time.
    }
  }, [key]);
  return [seen, markSeen];
}
