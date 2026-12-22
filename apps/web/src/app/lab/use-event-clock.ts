"use client";

import {
  benchClockProjection,
  benchTime,
  EMPTY_CLOCK,
  nextClockSpeed,
  onBenchTime,
  replay,
  setClockPlaying,
  type LabEvent,
} from "@pa/engine";
import { useCallback, useEffect, useMemo, type SetStateAction } from "react";

import type { AttemptHandle } from "./use-attempt";

/**
 * Pause for a practical whose bench runs on its events' own times (Ohm's law, the
 * method of mixtures): the clock is kept in the attempt (`@pa/engine` clock), so it carries on
 * across a reload as the bench itself does. `toBench` turns a wall time into bench time, and
 * `events` are the attempt's events on bench time, for the experiment's own projection.
 */
export function useEventClock(handle: AttemptHandle | undefined) {
  const state = useMemo(
    () => (handle ? replay(benchClockProjection, handle.attempt, handle.events) : EMPTY_CLOCK),
    [handle],
  );
  const events = useMemo<readonly LabEvent[]>(
    () => (handle ? onBenchTime(state, handle.events) : []),
    [handle, state],
  );
  const toBench = useCallback((wall: number) => benchTime(state, wall), [state]);
  const setPlaying = useCallback(
    (next: SetStateAction<boolean>) => {
      if (!handle) return;
      const e = setClockPlaying(state, typeof next === "function" ? next(state.playing) : next);
      if (e) void handle.record([e]);
    },
    [handle, state],
  );
  // The bench runs at normal speed (ADR 0055). A run left at another speed, when there was a
  // choice, comes back to it; the time it has already kept stays as it was.
  useEffect(() => {
    if (handle && state.speed !== 1) void handle.record([nextClockSpeed(state)]);
  }, [handle, state]);
  const { playing } = state;
  // The playback bar's part: the same object until the clock changes.
  const controls = useMemo(() => ({ playing, setPlaying }), [playing, setPlaying]);
  return { controls, playing, toBench, events };
}
