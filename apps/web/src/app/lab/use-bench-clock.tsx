"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { benchFrame } from "../lite";

/**
 * The bench time after a frame, s, from the time before it and the two frames' clocks, ms.
 * A step is at most 0.1 s, so a tab coming back from the background does not jump the swing, and
 * never less than nothing: a frame's time is when it began, which can be before the clock was
 * started in it, and the physics refuses a time before the start.
 */
export const afterFrame = (time: number, last: number, now: number) =>
  time + Math.min(0.1, Math.max(0, (now - last) / 1000));

/**
 * The bench's own time, in seconds: it runs while playing and stops when paused. The
 * stopwatch and the swing both run on it, so a pause holds both together.
 * With reduced motion preferred, the bench starts paused.
 *
 * The time is not React state: each frame it reaches only the parts that show it (the bench, the
 * stopwatch, the count-along) through `subscribe`, so the rest of the lab is not drawn again 60
 * times a second (master plan, "Performance budgets": 30 fps on the benchmark phone).
 * `on` is whether anything on the screen runs on this clock at all.
 */
export function useBenchClock(on = true) {
  const [playing, setPlaying] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const timeRef = useRef(0);
  const listeners = useRef(new Set<() => void>());
  const notify = useCallback(() => listeners.current.forEach((l) => l()), []);

  useEffect(() => {
    if (!playing || !on) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      timeRef.current = afterFrame(timeRef.current, last, now);
      benchFrame(now - last);
      last = now;
      notify();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, on, notify]);

  /** The bench time right now. */
  const now = useCallback(() => timeRef.current, []);

  /** Be told at every tick of the bench clock. */
  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const reset = useCallback(() => {
    timeRef.current = 0;
    notify();
  }, [notify]);

  return { now, subscribe, playing, setPlaying, reset };
}

export type BenchClock = ReturnType<typeof useBenchClock>;

/** The bench time, read in a component that redraws with it. */
export function useClockTime(clock: Pick<BenchClock, "now" | "subscribe">) {
  return useSyncExternalStore(clock.subscribe, clock.now, () => 0);
}

/** Draw something that moves with the bench clock, without drawing the rest again. */
export function Clocked({
  clock,
  children,
}: {
  clock: Pick<BenchClock, "now" | "subscribe">;
  children: (time: number) => ReactNode;
}) {
  return <>{children(useClockTime(clock))}</>;
}
