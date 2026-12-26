import { describe, expect, test } from "bun:test";

import {
  benchClockProjection,
  benchTime,
  CLOCK_EVENT,
  EMPTY_CLOCK,
  nextClockSpeed,
  onBenchTime,
  replay,
  setClockPlaying,
  type Attempt,
  type LabEvent,
} from "../src";

const attempt: Attempt = {
  id: "a",
  experimentId: "method-of-mixtures",
  mode: "guided",
  seed: 1,
  createdAt: 0,
  updatedAt: 0,
  formatVersion: 1,
  experimentVersion: "1.0.0",
};
let n = 0;
const at = (ms: number, kind: string, data: LabEvent["data"] = {}): LabEvent => ({
  kind,
  data,
  id: `e${++n}`,
  attemptId: "a",
  seq: n,
  device: "d",
  at: ms,
});
const clock = (ms: number, data: { playing?: boolean; speed?: number }) =>
  at(ms, CLOCK_EVENT, data);

describe("the bench clock", () => {
  test("runs with the wall clock until it is paused or its speed changes", () => {
    const state = replay(benchClockProjection, attempt, []);
    expect(state).toEqual(EMPTY_CLOCK);
    expect(benchTime(state, 12_345)).toBe(12_345);
  });

  test("stands still while paused, and carries on from there", () => {
    const state = replay(benchClockProjection, attempt, [
      clock(10_000, { playing: false }),
      clock(70_000, { playing: true }),
    ]);
    expect(state.playing).toBe(true);
    expect(benchTime(state, 5_000)).toBe(5_000);
    expect(benchTime(state, 40_000)).toBe(10_000);
    // A minute paused: the bench is a minute behind the wall from then on.
    expect(benchTime(state, 80_000)).toBe(20_000);
  });

  test("runs at the chosen speed: twice as fast, then half as fast", () => {
    const state = replay(benchClockProjection, attempt, [
      clock(1_000, { speed: 2 }),
      clock(3_000, { speed: 0.5 }),
    ]);
    expect(state.speed).toBe(0.5);
    expect(benchTime(state, 3_000)).toBe(5_000);
    expect(benchTime(state, 7_000)).toBe(7_000);
  });

  test("keeps its speed through a pause", () => {
    const state = replay(benchClockProjection, attempt, [
      clock(0, { speed: 2 }),
      clock(1_000, { playing: false }),
      clock(5_000, { playing: true }),
    ]);
    expect(state.speed).toBe(2);
    expect(benchTime(state, 6_000)).toBe(4_000);
  });

  test("never runs backwards, whatever order the events' times come in", () => {
    const state = replay(benchClockProjection, attempt, [
      clock(5_000, { playing: false }),
      clock(4_000, { playing: true }),
    ]);
    const times = [0, 4_000, 5_000, 6_000, 9_000].map((w) => benchTime(state, w));
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  test("ignores damaged clock events and other kinds", () => {
    const state = replay(benchClockProjection, attempt, [
      at(1_000, "reading.take", { playing: false }),
      clock(2_000, { speed: 3 }),
    ]);
    expect(state.speed).toBe(1);
    expect(state.playing).toBe(true);
    expect(benchTime(state, 9_000)).toBe(9_000);
  });

  test("makes an event only for a change, and steps through the speeds", () => {
    expect(setClockPlaying(EMPTY_CLOCK, true)).toBeUndefined();
    expect(setClockPlaying(EMPTY_CLOCK, false)).toEqual({
      kind: CLOCK_EVENT,
      data: { playing: false },
    });
    const speeds: number[] = [];
    let state = EMPTY_CLOCK;
    for (let i = 0; i < 3; i += 1) {
      const e = nextClockSpeed(state);
      state = benchClockProjection.apply(state, at(i * 1000, e.kind, e.data));
      speeds.push(state.speed);
    }
    expect(speeds).toEqual([2, 0.5, 1]);
  });

  test("puts an experiment's events on bench time", () => {
    const pause = clock(10_000, { playing: false });
    const play = clock(40_000, { playing: true });
    const reading = at(50_000, "reading.take");
    const state = replay(benchClockProjection, attempt, [pause, play]);
    expect(onBenchTime(state, [reading])[0]!.at).toBe(20_000);
    // With the clock never touched, the same events come back.
    const events = [reading];
    expect(onBenchTime(EMPTY_CLOCK, events)).toBe(events);
  });
});
