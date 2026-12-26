import {
  createMemoryStore,
  eventsOnBenchTime,
  examProjection,
  redoEvents,
  replay,
  type Attempt,
  type LabEvent,
  type NewEvent,
} from "@pa/engine";
import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import {
  benchProjection,
  CORRECT_LEADS,
  examClock,
  keyIntervalsAt,
  keyLeftClosed,
  polarisationAt,
} from "../src";

/**
 * A redo starts with the bench as the first run left it on reaching the step. What a bench reads
 * from the times of its events (how long the key was closed, how tired the cell is) comes too.
 */
const MINUTE = 60_000;

/** A first run whose events are the given gaps apart, then the redo of it from Tabulate. */
async function redone(mode: Attempt["mode"], events: [NewEvent, number][]) {
  let now = 1_800_000_000_000;
  const store = createMemoryStore({ device: "d", now: () => now });
  const start = { experimentId: "ohms-law", experimentVersion: "1.0.0", mode, seed: 7 };
  const first = await store.createAttempt(start);
  for (const [e, gap] of events) {
    now += gap;
    await store.append(first.id, [e]);
  }
  const reached = now;
  await store.append(first.id, [{ kind: "step.go-to", data: { step: "tabulate" } }]);
  // They redo it days later.
  now += 3 * 24 * 60 * MINUTE;
  const second = await store.createAttempt(start);
  const held = await store.events(first.id);
  await store.append(second.id, redoEvents(held, "tabulate", first.id)!);
  const before = held.filter((e) => e.kind !== "step.go-to");
  return { first, before, reached, second, after: await store.events(second.id), now };
}

const wired: [NewEvent, number][] = CORRECT_LEADS.map(([from, to]) => [
  { kind: "lead.connect", data: { from, to } },
  1000,
]);
const bench = (a: Attempt, events: readonly LabEvent[]) =>
  replay(benchProjection, a, eventsOnBenchTime(a, events));

describe("redoing Ohm's law", () => {
  test("a key left closed for five minutes was left closed in the redo too", async () => {
    const r = await redone("guided", [
      ...wired,
      [{ kind: "key.close", data: {} }, 1000],
      [{ kind: "key.open", data: {} }, 5 * MINUTE],
    ]);
    const found = (a: Attempt, events: readonly LabEvent[], at: number) => {
      const b = bench(a, events);
      return keyLeftClosed.check({
        world: b.world,
        keyIntervals: keyIntervalsAt(b, at),
        scrapes: b.scrapes,
      });
    };
    expect(found(r.first, r.before, r.reached)).toHaveLength(1);
    expect(found(r.second, r.after, r.now)).toEqual(found(r.first, r.before, r.reached));
  });

  test("whatever was done with the key and the clock, the cell and the times are the same", async () => {
    const press = fc.constantFrom<NewEvent>(
      { kind: "key.close", data: {} },
      { kind: "key.open", data: {} },
      { kind: "bench.clock", data: { playing: false } },
      { kind: "bench.clock", data: { playing: true } },
      { kind: "bench.clock", data: { speed: 2 } },
    );
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.tuple(press, fc.integer({ min: 0, max: 10 * MINUTE })), { maxLength: 12 }),
        async (presses) => {
          const r = await redone("guided", [...wired, ...presses]);
          const [one, two] = [bench(r.first, r.before), bench(r.second, r.after)];
          expect(two.keyClosed).toBe(one.keyClosed);
          expect(two.leads).toEqual(one.leads);
          expect(polarisationAt(two, two.lastAt)).toBeCloseTo(polarisationAt(one, one.lastAt), 9);
          const lasted = (b: typeof one) => b.keyIntervals.map((k) => k.to - k.from);
          expect(lasted(two).length).toBe(lasted(one).length);
          lasted(two).forEach((s, i) => expect(s).toBeCloseTo(lasted(one)[i]!, 6));
        },
      ),
    );
  });
});

test("an exam redone from a step has the time it had left there, not a fresh hour", async () => {
  const r = await redone("exam", [
    [{ kind: "exam.start", data: {} }, 1000],
    [{ kind: "step.complete", data: {} }, 25 * MINUTE],
  ]);
  const left = (a: Attempt, events: readonly LabEvent[], at: number) =>
    examClock(replay(examProjection, a, events).startedAt!, at).left;
  expect(left(r.first, r.before, r.reached)).toBe(35 * MINUTE);
  expect(left(r.second, r.after, r.now)).toBe(35 * MINUTE);
});
