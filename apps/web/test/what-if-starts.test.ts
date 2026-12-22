import { coachProjection, replay, type Attempt, type LabEvent } from "@pa/engine";
import {
  benchProjection,
  CORRECT_LEADS,
  lensBenchProjection,
  methodOfMixtures,
  mixturesProjection,
  pinsBenchProjection,
  solidProjection,
  WHAT_IF_MODELS,
  type WhatIfModel,
  type WhatIfSet,
} from "@pa/experiments";
import { describe, expect, test } from "bun:test";

import { inWhatIf, nextStepOf } from "../src/app/lab/lab-steps";
import { practicalWhatIfStart } from "../src/app/lab/what-if/starts";

// Open on the bench: every practical's what-if run, replayed through its real bench and the step
// machine, opens at Measure with the bench built and its scenario's values on it.

const attempt = (experimentId: string): Attempt =>
  ({
    id: "a1",
    experimentId,
    mode: "what-if",
    seed: 7,
    createdAt: 1000,
    deviceId: "d1",
  }) as unknown as Attempt;

const eventsOf = (m: WhatIfModel, set: WhatIfSet): LabEvent[] =>
  practicalWhatIfStart(m.experiment, set)!.map(
    (e, i) => ({ ...e, attemptId: "a1", seq: i + 1, at: 1000 + i }) as unknown as LabEvent,
  );

/** The set-up as the lab has it, and every control at each of its ends. */
const setsOf = (m: WhatIfModel): WhatIfSet[] => [
  m.asSet,
  ...m.controls.flatMap((c) =>
    (c.kind === "slider" ? [c.min, c.max] : c.options.map((o) => o.value)).map((v) => ({
      ...m.asSet,
      [c.id]: v,
    })),
  ),
];

const ON_BENCH: Record<string, (events: LabEvent[], set: WhatIfSet) => void> = {
  "ohms-law": (events, set) => {
    const b = replay(benchProjection, attempt("ohms-law"), events);
    expect(b.leads).toHaveLength(CORRECT_LEADS.length);
    expect(b.world).toMatchObject({
      emf: set.emf!,
      internalResistance: set.r!,
      resistor: set.R!,
    });
  },
  "converging-lens": (events, set) => {
    const b = replay(lensBenchProjection, attempt("converging-lens"), events);
    expect(b.offAxis).toBe(0);
    expect(b.world.focalLength).toBeCloseTo(set.f! / 100, 9);
    expect(b.lens - b.object).toBeCloseTo(set.u! / 100, 9);
    expect(b.screen).toBeGreaterThan(b.lens);
  },
  "converging-lens-pins": (events, set) => {
    const b = replay(pinsBenchProjection, attempt("converging-lens-pins"), events);
    expect([b.objectTip, b.pinTip]).toEqual([0, 0]);
    expect(b.world.focalLength).toBeCloseTo(set.f! / 100, 9);
    expect(b.lens - b.object).toBeCloseTo(set.u! / 100, 9);
    expect(b.pin).toBeGreaterThan(b.lens);
  },
  "method-of-mixtures": (events, set) => {
    const b = replay(mixturesProjection, attempt("method-of-mixtures"), events);
    expect(b).toMatchObject({
      cold: set.V!,
      hot: methodOfMixtures.hot.volume,
      covered: true,
      env: { room: set.room!, hot: set.hot! },
    });
  },
  "method-of-mixtures-solid": (events, set) => {
    const b = replay(solidProjection, attempt("method-of-mixtures-solid"), events);
    expect(b.world.metal.c as number).toBe(set.c!);
    expect(b).toMatchObject({ water: set.water!, covered: true });
    expect(b.weighed.solid).toBeCloseTo(set.mass!, 0);
    expect(b.weighed.filled! - b.weighed.empty!).toBeCloseTo(set.water!, 0);
  },
};

describe("Open on the bench", () => {
  for (const m of WHAT_IF_MODELS)
    test(`${m.experiment} opens at Measure, built, with its scenario on the bench`, () => {
      for (const set of setsOf(m)) {
        const events = eventsOf(m, set);
        const state = replay(coachProjection, attempt(m.experiment), events);
        expect(state.step).toBe("measure");
        expect(state.completed).toContain("build");
        ON_BENCH[m.experiment]!(events, set);
      }
    });

  test("a what-if run ends at Analyse; a practice run goes on to the report", () => {
    expect(nextStepOf("what-if", "analyse")).toBeUndefined();
    expect(nextStepOf("practice", "analyse")).toBe("conclude");
    expect(inWhatIf("what-if", "report")).toBe(false);
    expect(nextStepOf("what-if", "plot")).toBe("analyse");
  });
});
