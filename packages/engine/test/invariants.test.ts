import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import {
  answersProjection,
  benchClockProjection,
  benchTime,
  CLOCK_EVENT,
  compareEvents,
  createMemoryStore,
  decideGraph,
  decideTable,
  EMPTY_GRAPH,
  EMPTY_TABLE,
  examProjection,
  exportAttempt,
  graphProjection,
  guidedProjection,
  importAttempt,
  redoEvents,
  replay,
  reportProjection,
  snapshotsProjection,
  STEPS,
  summariseRun,
  tableProjection,
  type Attempt,
  type Json,
  type LabEvent,
  type NewEvent,
  type TableCommand,
} from "../src";
import { testOptions } from "./helpers";

/**
 * The unwritten rules of the event log and what is rebuilt from it (docs/explanation/invariants.md
 * gives each an id). A passing property is evidence, not a proof; the proofs are in
 * validation/pa_validation/invariants.py.
 */

const attempt = (mode: Attempt["mode"] = "guided"): Attempt => ({
  id: "a",
  experimentId: "simple-pendulum",
  mode,
  seed: 1,
  createdAt: 1_000_000,
  updatedAt: 1_000_000,
  formatVersion: 1,
  experimentVersion: "1.0.0",
});

const event = (e: NewEvent, i: number, at = 1_000_000 + i): LabEvent => ({
  ...e,
  id: `e${i}`,
  attemptId: "a",
  seq: i + 1,
  device: "d",
  at,
});

const KINDS = [
  "step.go-to",
  "step.complete",
  "reading.record",
  "reading.delete",
  "reading.restore",
  "table.start",
  "table.columns",
  "table.row-add",
  "table.row-remove",
  "table.cell",
  "table.restore",
  "graph.axes",
  "graph.point",
  "graph.line",
  "graph.triangle",
  "report.edit",
  "report.reset",
  "report.format",
  "answer.write",
  "snapshot.take",
  "snapshot.move",
  "snapshot.delete",
  "exam.start",
  "exam.hand-in",
  "exam.mark-part-b",
  CLOCK_EVENT,
];
const KEYS = ["id", "row", "column", "value", "step", "to", "x", "y", "section", "text", "index"];
const plain: fc.Arbitrary<Json> = fc.oneof(
  fc.constantFrom<Json>(null, true, "", "r1", "r2", "build", "measure", "constructor"),
  fc.integer({ min: -3, max: 3 }),
);
/** Any event at all: the right kinds holding the wrong things. */
const anyEvent: fc.Arbitrary<NewEvent> = fc.record({
  kind: fc.constantFrom(...KINDS),
  data: fc.oneof(
    plain,
    fc.array(plain, { maxLength: 2 }),
    fc.dictionary(fc.constantFrom(...KEYS, "columns", "rows", "from", "playing", "speed"), plain),
  ),
});
const log = fc.array(fc.tuple(anyEvent, fc.integer({ min: 0, max: 2_000_000 })), { maxLength: 30 });
const eventsOf = (l: [NewEvent, number][]) => l.map(([e, at], i) => event(e, i, at));

const PROJECTIONS = {
  steps: guidedProjection,
  table: tableProjection,
  graph: graphProjection,
  report: reportProjection,
  answers: answersProjection,
  snapshots: snapshotsProjection,
  exam: examProjection,
  clock: benchClockProjection,
};

describe("event log", () => {
  for (const [name, projection] of Object.entries(PROJECTIONS))
    test(`L4 ${name}: a damaged log never throws, and an event never changes an earlier state`, async () => {
      await fc.assert(
        fc.property(log, (l) => {
          let state: unknown = projection.initial(attempt());
          for (const e of eventsOf(l)) {
            const before = JSON.stringify(state);
            const next: unknown = projection.apply(state as never, e);
            expect(JSON.stringify(state)).toBe(before);
            state = next;
          }
        }),
      );
    });

  test("L1 two different events are always in one order", async () => {
    const some = fc.record({
      seq: fc.integer({ min: 1, max: 3 }),
      device: fc.constantFrom("a", "b"),
      id: fc.constantFrom("x", "y", "z"),
    });
    await fc.assert(
      fc.property(some, some, (p, q) => {
        const [a, b] = [p, q] as unknown as [LabEvent, LabEvent];
        expect(Math.sign(compareEvents(a, b))).toBe(-Math.sign(compareEvents(b, a)) + 0 || 0);
        expect(compareEvents(a, b) === 0).toBe(JSON.stringify(a) === JSON.stringify(b));
      }),
    );
  });

  test("L3 new events go above every seq held, even after the largest a file may carry", async () => {
    const store = createMemoryStore(testOptions("here"));
    const file = (seq: number) => ({
      format: "physics-anatomy/attempt",
      version: 1,
      attempt: attempt(),
      events: [{ ...event({ kind: "k", data: {} }, 0), seq }],
    });
    await expect(importAttempt(store, file(Number.MAX_SAFE_INTEGER))).rejects.toThrow("seq");
    await importAttempt(store, file(1e12));
    const added = await store.append("a", [
      { kind: "k", data: {} },
      { kind: "k", data: {} },
    ]);
    expect(added.map((e) => e.seq)).toEqual([1e12 + 1, 1e12 + 2]);
  });

  test("L5 false if one id stands for two events: the devices keep what each had first", async () => {
    const [one, two] = [
      createMemoryStore(testOptions("1")),
      createMemoryStore(testOptions("2")),
    ] as const;
    await one.merge(attempt(), [event({ kind: "k", data: 1 }, 0)]);
    await two.merge(attempt(), [event({ kind: "k", data: 2 }, 0)]);
    await one.merge(attempt(), (await exportAttempt(two, "a")).events);
    await two.merge(attempt(), (await exportAttempt(one, "a")).events);
    expect(await one.events("a")).not.toEqual(await two.events("a"));
  });

  test("L6 a redo keeps the time between the events it copies, and ends now", async () => {
    // Ohm's law reads how long the key was closed from these times: 5 minutes became none.
    const step = event({ kind: "step.go-to", data: { step: "tabulate" } }, 99);
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.integer({ min: 0, max: 600_000 }), { minLength: 1, maxLength: 8 }),
        async (gaps) => {
          let at = 0;
          const first = gaps.map((g, i) => event({ kind: "k", data: { i } }, i, (at += g)));
          const news = redoEvents([...first, { ...step, at: at + 1000 }], "tabulate", "a")!;
          const store = createMemoryStore({ device: "d", now: () => 5_000_000_000 });
          const second = await store.createAttempt({
            experimentId: "ohms-law",
            experimentVersion: "1.0.0",
            mode: "guided",
            seed: 1,
          });
          const copied = await store.append(second.id, news);
          first.forEach((e, i) => expect(copied[i]!.at - copied[0]!.at).toBe(e.at - first[0]!.at));
          expect(copied.at(-1)!.at).toBe(5_000_000_000);
          expect(copied[first.length - 1]!.at).toBe(5_000_000_000 - 1000);
          expect(copied.every((e) => !("ago" in e))).toBe(true);
        },
      ),
    );
  });

  test("L6 a clock set back in the first run never dates its copy after now", () => {
    const back = [
      event({ kind: "k", data: {} }, 0, 900_000),
      event({ kind: "step.go-to", data: { step: "build" } }, 1, 100_000),
    ];
    expect(redoEvents(back, "build", "a")![0]!.ago).toBe(0);
  });
});

describe("steps", () => {
  const upTo = (...more: NewEvent[]): LabEvent[] =>
    [
      { kind: "step.complete", data: {} },
      { kind: "step.go-to", data: { step: "build" } },
      { kind: "step.complete", data: {} },
      { kind: "step.go-to", data: { step: "measure" } },
      { kind: "reading.record", data: { id: "r1", data: 1 } },
      { kind: "reading.record", data: { id: "r2", data: 2 } },
      ...more,
    ].map((e, i) => event(e, i));

  test("S7 a restored reading goes to the end, not back where it was taken", () => {
    const s = replay(
      guidedProjection,
      attempt(),
      upTo(
        { kind: "reading.delete", data: { id: "r1" } },
        { kind: "reading.restore", data: { id: "r1" } },
      ),
    );
    expect(s.readings.map((r) => r.id)).toEqual(["r2", "r1"]);
  });

  test("S8 false: Measure can be finished with every reading deleted since", () => {
    const s = replay(
      guidedProjection,
      attempt(),
      upTo(
        { kind: "step.complete", data: {} },
        { kind: "reading.delete", data: { id: "r1" } },
        { kind: "reading.delete", data: { id: "r2" } },
      ),
    );
    expect(s.completed).toContain("measure");
    expect(s.readings).toEqual([]);
  });

  test("S9 time spent is never less than none, whatever the device's clock does", async () => {
    await fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc
              .constantFrom(...STEPS)
              .chain((step) =>
                fc.constantFrom<NewEvent>(
                  { kind: "step.complete", data: { step } },
                  { kind: "step.go-to", data: { step } },
                ),
              ),
            fc.integer({ min: 0, max: 2_000_000 }),
          ),
          { maxLength: 20 },
        ),
        (l) => {
          const s = summariseRun(attempt(), eventsOf(l));
          return s.seconds >= 0 && Object.values(s.stepSeconds).every((v) => v >= 0);
        },
      ),
    );
  });
});

describe("clocks", () => {
  test("C1 bench time never runs back, however the clock's events arrive", async () => {
    const change = fc.record({
      kind: fc.constant(CLOCK_EVENT),
      data: fc.record(
        { playing: fc.boolean(), speed: fc.constantFrom(0.5, 1, 2, 7) },
        { requiredKeys: [] },
      ),
    });
    const wall = fc.integer({ min: 0, max: 2_000_000 });
    await fc.assert(
      fc.property(fc.array(fc.tuple(change, wall), { maxLength: 12 }), wall, wall, (l, p, q) => {
        const clock = replay(benchClockProjection, attempt(), eventsOf(l));
        return benchTime(clock, Math.min(p, q)) <= benchTime(clock, Math.max(p, q));
      }),
    );
  });

  test("C2 a script is never handed in before its exam began", async () => {
    const wall = fc.integer({ min: 0, max: 2_000_000 });
    await fc.assert(
      fc.property(wall, wall, (start, end) => {
        const s = replay(examProjection, attempt("exam"), [
          event({ kind: "exam.start", data: {} }, 0, start),
          event({ kind: "exam.hand-in", data: { auto: true } }, 1, end),
        ]);
        return s.handedInAt! >= s.startedAt!;
      }),
    );
  });
});

describe("table and graph", () => {
  const ids = fc.constantFrom("", "a", "b", "x".repeat(41));
  const columns = fc
    .uniqueArray(fc.constantFrom("a", "b", "c", ""), { maxLength: 3 })
    .map((l) =>
      l.map((id) => ({ id, symbol: "l", kind: "length", unit: "m", role: "measured" }) as const),
    );
  const command: fc.Arbitrary<TableCommand> = fc.oneof(
    fc.record({
      type: fc.constant("start-table"),
      layout: fc.constantFrom("standard", "own"),
      columns,
    }),
    fc.record({ type: fc.constant("set-columns"), columns }),
    fc.record({ type: fc.constant("add-row"), id: ids }),
    fc.record({ type: fc.constant("remove-row"), id: ids }),
    fc.record({ type: fc.constant("set-cell"), row: ids, column: ids, value: fc.string() }),
  ) as fc.Arbitrary<TableCommand>;

  test("T1 what the table accepts, a replay applies; and Undo can always put it back", async () => {
    await fc.assert(
      fc.property(fc.array(command, { maxLength: 25 }), (commands) => {
        let state = EMPTY_TABLE;
        let n = 0;
        for (const c of commands) {
          const d = decideTable(state, c);
          if (!d.ok) continue;
          const next = d.events.reduce((s, e) => tableProjection.apply(s, event(e, n++)), state);
          // Every command but these always changes something.
          if (c.type !== "set-columns" && c.type !== "start-table") expect(next).not.toEqual(state);
          const undo = decideTable(next, { type: "restore", table: state });
          if (!undo.ok) throw new Error(`undo refused: ${undo.reason}`);
          const undone = undo.events.reduce(
            (s, e) => tableProjection.apply(s, event(e, n++)),
            next,
          );
          expect(undone).toEqual(state);
          state = next;
        }
      }),
    );
  });

  test("G1 what the graph accepts, a replay applies", async () => {
    const v = fc.double({ min: -1e6, max: 1e6, noNaN: true });
    const point = fc.record({ x: v, y: v });
    const axis = fc.record({
      column: fc.constantFrom("", "l", "T²"),
      start: v,
      per2cm: fc.constantFrom(0, 0.1, 0.3, 1, 50),
    });
    await fc.assert(
      fc.property(axis, axis, point, point, fc.constantFrom("", "r1"), (x, y, p, q, row) => {
        let state = EMPTY_GRAPH;
        for (const [i, c] of (
          [
            { type: "set-axes", sheet: { x, y } },
            { type: "plot", point: { row, ...p } },
            { type: "draw-line", line: { from: p, to: q } },
            { type: "draw-triangle", triangle: { a: p, b: q } },
          ] as const
        ).entries()) {
          const d = decideGraph(state, c);
          if (!d.ok) continue;
          const next = graphProjection.apply(state, event(d.events[0]!, i));
          expect(next).not.toEqual(state);
          state = next;
        }
        // Nothing is ever on a graph without axes.
        return !!state.sheet || (!state.plotted.length && !state.line && !state.triangle);
      }),
    );
  });
});
