import { replay, type Projection } from "../events/replay";
import type { Attempt, LabEvent, NewEvent } from "../events/types";

/**
 * The bench clock of a practical whose bench runs on the attempt's own events (Ohm's law's cell
 * polarising, a mixture settling, a solid cooling between minute readings). Pausing it and
 * changing its speed are events too, so the bench keeps its time across a reload exactly as it
 * keeps everything else, and the experiment's own model, which works from the times of its
 * events, runs on bench time without knowing a clock exists.
 *
 * Bench time is measured in ms on the wall clock's scale: until the first pause or change of
 * speed the two are the same. After that, bench time runs at the chosen speed, and not at all
 * while paused.
 */

/** The speeds the playback bar steps through: normal, fast, then slow. */
export const CLOCK_SPEEDS = [1, 2, 0.5] as const;
export type ClockSpeed = (typeof CLOCK_SPEEDS)[number];

export const CLOCK_EVENT = "bench.clock";

/** From `from` (wall ms) the bench runs at `rate` (0 while paused); `bench` is its time there. */
interface Segment {
  from: number;
  bench: number;
  rate: number;
}

export interface BenchClockState {
  playing: boolean;
  speed: ClockSpeed;
  segments: readonly Segment[];
}

export const EMPTY_CLOCK: BenchClockState = { playing: true, speed: 1, segments: [] };

const isSpeed = (v: unknown): v is ClockSpeed => CLOCK_SPEEDS.includes(v as ClockSpeed);

/** Bench time, ms, at a wall time, ms. */
export function benchTime(state: BenchClockState, wall: number): number {
  let s: Segment | undefined;
  for (const seg of state.segments) {
    if (seg.from > wall) break;
    s = seg;
  }
  return s ? s.bench + (wall - s.from) * s.rate : wall;
}

export const benchClockProjection: Projection<BenchClockState> = {
  initial: () => EMPTY_CLOCK,
  apply(state, e) {
    if (e.kind !== CLOCK_EVENT) return state;
    const d = (e.data ?? {}) as { playing?: unknown; speed?: unknown };
    const playing = typeof d.playing === "boolean" ? d.playing : state.playing;
    const speed = isSpeed(d.speed) ? d.speed : state.speed;
    // Events from another device may arrive out of time order; the bench never runs backwards.
    const from = Math.max(e.at, state.segments.at(-1)?.from ?? -Infinity);
    const segment = { from, bench: benchTime(state, from), rate: playing ? speed : 0 };
    return { playing, speed, segments: [...state.segments, segment] };
  },
};

/** The event that sets the clock playing or paused, or undefined if it already is. */
export function setClockPlaying(state: BenchClockState, playing: boolean): NewEvent | undefined {
  return state.playing === playing ? undefined : { kind: CLOCK_EVENT, data: { playing } };
}

/** The event that moves the clock on to the next speed. */
export function nextClockSpeed(state: BenchClockState): NewEvent {
  const speed = CLOCK_SPEEDS[(CLOCK_SPEEDS.indexOf(state.speed) + 1) % CLOCK_SPEEDS.length]!;
  return { kind: CLOCK_EVENT, data: { speed } };
}

/**
 * The events with their times on the bench clock, for an experiment's own projection: its model
 * then runs at the chosen speed and stands still while the bench is paused.
 */
export function onBenchTime(state: BenchClockState, events: readonly LabEvent[]): LabEvent[] {
  if (state.segments.length === 0) return events as LabEvent[];
  return events.map((e) => ({ ...e, at: benchTime(state, e.at) }));
}

/** An attempt's events on its own bench clock: for a report or an exam's marking. */
export const eventsOnBenchTime = (attempt: Attempt, events: readonly LabEvent[]) =>
  onBenchTime(replay(benchClockProjection, attempt, events), events);
