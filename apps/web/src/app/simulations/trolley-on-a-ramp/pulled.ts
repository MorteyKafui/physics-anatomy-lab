/**
 * The trolley on a level track, pulled by a hanging mass over a pulley: its numbers, all from
 * @pa/physics, and its own screen. Of six 50 g discs, those that do not hang ride on the trolley, so
 * moving one changes the force and nothing else: the laboratory's way to show that a = F/m.
 */
import { PULL_SETUP, TROLLEY_SETUP } from "@pa/apparatus/trolley-on-a-ramp";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import {
  coastingLoss,
  pulledEnergy,
  pulledForces,
  pulledRun,
  pulledStays,
  type PulledRun,
  type Trolley,
} from "@pa/physics";

import { snap } from "../_screen/logic";
import type { Formula, Happens, Simulation } from "../_screen/types";
import type { Walk } from "../_screen/walk";
import {
  EMPTY,
  G,
  HANGING,
  INITIAL_PULLED,
  LOAD,
  roof,
  RUBBING,
  START_PULLED,
  WHEELS,
  type TrolleyState,
} from "./model";

const KIT = (PULL_SETUP.disc * PULL_SETUP.discs) / 1000;
const LANDING = PULL_SETUP.landing;

/** All that moves while the thread pulls, kg: the trolley, its load and all six discs. */
export const totalOf = (s: TrolleyState) => EMPTY + KIT + (s.load + (s.parcel ?? 0)) / 1000;
/** The trolley with all that rides on it. */
export const riderOf = (s: TrolleyState): Trolley => ({
  mass: totalOf(s) - s.hanging / 1000,
  wheels: WHEELS,
  rubbing: RUBBING[s.surface].moving,
  holding: RUBBING[s.surface].holding,
});
export const pullOf = (s: TrolleyState) => ({ hanging: s.hanging / 1000, g: G });
export const pullForces = (s: TrolleyState) => pulledForces(riderOf(s), pullOf(s));

const runs = new WeakMap<TrolleyState, PulledRun>();
export function pulledRunOf(s: TrolleyState): PulledRun {
  let run = runs.get(s);
  if (!run) {
    run = pulledRun(riderOf(s), pullOf(s), {
      start: s.start / 100,
      landing: LANDING,
      bottom: TROLLEY_SETUP.bottom,
    });
    runs.set(s, run);
  }
  return run;
}
/** One that does not move at all is watched for as long as it takes to be sure. */
export const pulledEnd = (s: TrolleyState) => pulledRunOf(s).ends || 1.5;

/** t seconds after it is let go; nothing once it has reached the stop. */
function momentOf(s: TrolleyState, time: number) {
  const run = pulledRunOf(s);
  if (run.how === "bottom" && time > run.ends) return undefined;
  const now = run.at(run.how === "bottom" ? Math.min(time, run.ends * (1 - 1e-9)) : time);
  return { ...now, e: pulledEnergy(riderOf(s), pullOf(s), now, LANDING) };
}

export function pulledWay(s: TrolleyState, time: number | null) {
  const run = pulledRunOf(s);
  if (run.lands === undefined) return "still";
  if (time === null || time < run.lands) return "pulled";
  return run.how === "stopped" && time >= run.ends ? "stopped" : "coasts";
}

export interface PulledReadings {
  readonly acceleration: number;
  /** The weight that hangs, N. */
  readonly force: number;
  readonly tension: number;
  /** When it lands, s, and how fast the trolley is then, m/s; nothing if it never moves. */
  readonly lands: number | undefined;
  readonly fastest: number;
  /** Slowing after that, m/s². */
  readonly loss: number;
}
export function withPull(s: TrolleyState): PulledReadings {
  const [f, run] = [pullForces(s), pulledRunOf(s)];
  return {
    acceleration: f.acceleration,
    force: f.weight,
    tension: f.tension,
    lands: run.lands,
    fastest: run.fastest,
    loss: coastingLoss(riderOf(s), pullOf(s)),
  };
}

/** Acceleration against the weight that hangs, as discs are moved over: nearly straight through 0. */
export function forceLine(s: TrolleyState): [number, number][] {
  const all = totalOf(s);
  return Array.from({ length: 65 }, (_, i): [number, number] => {
    const hanging = i * 0.005;
    const t = { ...riderOf(s), mass: all - hanging };
    return [hanging * G, pulledForces(t, { hanging, g: G }).acceleration];
  });
}
/** Acceleration against 1 ÷ all that moves, with the same weight hanging: nearly straight as well. */
export function massLine(s: TrolleyState): [number, number][] {
  const pull = pullOf(s);
  return Array.from({ length: 53 }, (_, i): [number, number] => {
    const over = Math.max(0.01, i * 0.025);
    return [
      over,
      pulledForces({ ...riderOf(s), mass: 1 / over - pull.hanging }, pull).acceleration,
    ];
  });
}

const n3 = (v: number) => v.toFixed(3);
const a2 = (v: number) => v.toFixed(2);
/** A mass in kilograms, without the noise of adding them up. */
const kg = (v: number) => String(Number(v.toFixed(3)));
const g3 = G.toFixed(3);
const acc = (s: TrolleyState) => withPull(s).acceleration;

export function happensPulled(s: TrolleyState): Happens {
  const [f, rider, r] = [pullForces(s), riderOf(s), withPull(s)];
  const m = s.hanging / 1000;
  const still = pulledStays(rider, pullOf(s));
  const mu = RUBBING[s.surface];
  const weight: Formula = {
    says: t("tr.pull.formula.weight"),
    formula: "F = m × g",
    worked: `F = ${kg(m)} × ${g3} = ${n3(f.weight)} N`,
  };
  const formulas: [Formula, ...Formula[]] = still
    ? [
        weight,
        {
          says: t("tr.formula.most"),
          formula: "Fₘ = μₛ × M × g",
          worked: `Fₘ = ${mu.holding} × ${kg(rider.mass)} × ${g3} = ${n3(f.most)} N`,
        },
      ]
    : [
        weight,
        {
          says: t("tr.pull.formula.rubs"),
          formula: "R = μ × M × g",
          worked: `R = ${mu.moving} × ${kg(rider.mass)} × ${g3} = ${n3(f.friction)} N`,
        },
        {
          says: t("tr.pull.formula.gains"),
          formula: "a = (F − R) ÷ (M + m + ½w)",
          worked: `a = (${n3(f.weight)} − ${n3(f.friction)}) ÷ (${kg(rider.mass)} + ${kg(m)} + ${WHEELS / 2}) = ${a2(f.acceleration)} m/s²`,
        },
        {
          says: t("tr.pull.formula.thread"),
          formula: "T = m × (g − a)",
          worked: `T = ${kg(m)} × (${g3} − ${a2(f.acceleration)}) = ${n3(f.tension)} N`,
        },
      ];
  const row = (id: string, name: string, value: string) => ({ id, name, value });
  return {
    title: t(still ? "tr.pull.still.title" : "tr.pull.title"),
    formulas,
    rows: [
      row("weight", t("tr.pull.row.weight"), `${n3(f.weight)} N`),
      row("tension", t("tr.pull.row.tension"), `${n3(f.tension)} N`),
      row("friction", t("tr.pull.row.friction"), `${n3(f.friction)} N`),
      row("total", t("tr.pull.row.total"), `${kg(totalOf(s))} kg`),
      ...(still
        ? []
        : [
            row(
              "after",
              t("tr.pull.row.after"),
              t("tr.pull.row.after.value", { v: a2(r.fastest), loss: a2(r.loss) }),
            ),
          ]),
    ],
    why: t(still ? "tr.pull.still.why" : "tr.pull.happens"),
  };
}

/** Its walk: the shortcut that forgets the hanging mass has to be moved as well. */
const PULLED_WALK: Walk<TrolleyState> = {
  lead: t("tr.pull.walk.lead"),
  label: t("tr.pull.walk.label"),
  unit: t("tr.unit.g"),
  unitName: t("tr.unit.gName"),
  spec: { min: 5, max: 1000, step: 5, decimals: 0, fine: 5, coarse: 100 },
  start: 10,
  formulaLabel: t("tr.pull.walk.formula"),
  fullLabel: t("tr.walk.full"),
  answer: { unit: t("tr.unit.a"), decimals: 2 },
  gap: { unit: t("tr.unit.a"), decimals: 2, scale: 1 },
  step: () => 0.05,
  stepWords: () => t("tr.walk.step"),
  stepsName: t("tr.walk.steps"),
  at: (s, grams) => {
    const rider = riderOf(s);
    const m = grams / 1000;
    const formula = (m * G) / rider.mass;
    // First the hanging mass moved as well, with nothing else in the way; then the wheels and rubbing.
    const both = (m * G) / (rider.mass + m);
    const full = pulledForces(rider, { hanging: m, g: G }).acceleration;
    return {
      formula,
      full,
      effects: [
        {
          id: "hanging",
          name: t("tr.pull.walk.hanging"),
          size: both - formula,
          words: () => t("tr.pull.walk.hanging.words", { by: (formula - both).toFixed(3) }),
        },
        {
          id: "rubbing",
          name: t("tr.pull.walk.rubbing"),
          size: full - both,
          words: () => t("tr.pull.walk.rubbing.words", { by: (both - full).toFixed(3) }),
        },
      ],
    };
  },
  prompt: {
    text: t("tr.pull.walk.try"),
    why: (edge) => t("tr.pull.walk.try.why", { edge }),
  },
};

/** The same trolley, load and pad with half as much hanging or less. */
const gentler = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast(
    (b) =>
      b.pulled &&
      b.surface === s.surface &&
      b.load === s.load &&
      acc(b) > 0 &&
      s.hanging >= 2 * b.hanging,
  );
/** The same pull with less to move, and twice the acceleration or more. */
const lighter = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast(
    (b) =>
      b.pulled &&
      b.surface === s.surface &&
      b.hanging === s.hanging &&
      b.load < s.load &&
      acc(s) > 0 &&
      acc(b) >= 2 * acc(s),
  );

/** Its screen, from the one for the ramp. */
export function pulledAlong(ramp: Simulation<TrolleyState>): Simulation<TrolleyState> {
  const own = (id: string) => ramp.controls.find((c) => c.id === id)!;
  return {
    ...ramp,
    question: t("tr.pull.question"),
    lead: t("tr.pull.lead"),
    initial: INITIAL_PULLED,
    run: {
      ...ramp.run!,
      ends: {
        at: pulledEnd,
        said: (s) => {
          const r = withPull(s);
          if (r.lands === undefined) return t("tr.pull.said.still");
          return t(
            pulledRunOf(s).how === "stopped" ? "tr.pull.said.stopped" : "tr.pull.said.bottom",
            { t: a2(r.lands), v: a2(r.fastest) },
          );
        },
      },
      span: (s) => roof(pulledEnd(s) * 1.02),
      tracks: [
        {
          id: "velocity",
          name: t("tr.track.velocity"),
          title: t("tr.pull.track.velocity.title"),
          yLabel: t("tr.track.velocity.y"),
          lines: [{ name: t("tr.track.velocity"), at: (s, time) => momentOf(s, time)?.v ?? NaN }],
          range: (s) => [0, roof(Math.max(withPull(s).fastest * 1.05, 0.5))],
          label: (s) =>
            t("tr.pull.track.velocity.label", {
              v: a2(withPull(s).fastest),
              t: a2(withPull(s).lands ?? 0),
            }),
        },
        {
          id: "distance",
          name: t("tr.track.distance"),
          title: t("tr.track.distance.title"),
          yLabel: t("tr.track.distance.y"),
          lines: [{ name: t("tr.track.distance"), at: (s, time) => momentOf(s, time)?.x ?? NaN }],
          range: () => [0, 2],
          label: (s) => t("tr.track.distance.label", { cm: s.start, t: a2(pulledRunOf(s).ends) }),
        },
        {
          id: "acceleration",
          name: t("tr.track.acceleration"),
          title: t("tr.pull.track.acceleration.title"),
          yLabel: t("tr.track.acceleration.y"),
          lines: [
            { name: t("tr.track.acceleration"), at: (s, time) => momentOf(s, time)?.a ?? NaN },
          ],
          range: (s) => {
            const r = withPull(s);
            return [r.loss > 0.1 ? -roof(r.loss * 1.1) : -0.1, roof(Math.max(acc(s) * 1.1, 0.5))];
          },
          label: (s) =>
            t("tr.pull.track.acceleration.label", { a: a2(acc(s)), loss: a2(withPull(s).loss) }),
        },
        {
          id: "energy",
          bars: true,
          name: t("tr.track.energy"),
          title: t("tr.pull.track.energy.title"),
          yLabel: t("tr.track.energy.y"),
          lines: [
            { name: t("tr.track.moving"), at: (s, time) => momentOf(s, time)?.e.moving ?? NaN },
            { name: t("tr.track.stored"), at: (s, time) => momentOf(s, time)?.e.stored ?? NaN },
            { name: t("tr.track.total"), at: (s, time) => momentOf(s, time)?.e.total ?? NaN },
          ],
          range: (s) => [0, roof(momentOf(s, 0)!.e.total * 1.05)],
          label: (s) =>
            t("tr.pull.track.energy.label", {
              e: a2(momentOf(s, 0)!.e.total),
              left: a2(
                withPull(s).lands === undefined
                  ? momentOf(s, 0)!.e.total
                  : momentOf(s, withPull(s).lands!)!.e.total,
              ),
            }),
        },
      ],
    },
    happens: happensPulled,
    controls: [
      {
        kind: "number",
        id: "hanging",
        label: t("tr.pull.hanging"),
        unit: t("tr.unit.g"),
        unitName: t("tr.unit.gName"),
        spec: HANGING,
        note: (s) => t("tr.pull.hanging.note", { rest: HANGING.max - s.hanging }),
        get: (s) => s.hanging,
        set: (s, hanging) => ({ ...s, hanging: snap(hanging, HANGING) }),
      },
      {
        kind: "number",
        id: "load",
        label: t("tr.pull.load"),
        unit: t("tr.unit.g"),
        unitName: t("tr.unit.gName"),
        spec: LOAD,
        note: (s) => t("tr.pull.load.note", { kg: kg(totalOf(s)) }),
        get: (s) => s.load,
        set: (s, load) => ({ ...s, load: snap(load, LOAD) }),
      },
      {
        kind: "number",
        id: "start",
        label: t("tr.start"),
        unit: t("tr.unit.cm"),
        unitName: t("tr.unit.cmName"),
        spec: START_PULLED,
        note: () => t("tr.pull.start.note", { cm: LANDING * 100 }),
        get: (s) => s.start,
        set: (s, start) => ({ ...s, start: snap(start, START_PULLED) }),
      },
      { ...own("pad"), label: t("tr.pull.pad") },
    ],
    legend: [
      ...ramp.legend.filter((e) => e.group === "trolley" || e.group === "sensor"),
      { group: "ramp", letter: "", label: t("tr.pull.part.track") },
      { group: "pulley", letter: "", label: t("tr.pull.part.pulley") },
      { group: "hanger", letter: "", label: t("tr.pull.part.hanger") },
      { group: "tray", letter: "", label: t("tr.pull.part.tray") },
    ].map((e, i) => ({ ...e, letter: String.fromCharCode(65 + i) })),
    watch: (s) => ({ value: a2(acc(s)), unit: t("tr.pull.watch") }),
    readings: (s) => {
      const r = withPull(s);
      return [
        { id: "a", label: t("tr.pull.read.a"), value: `${a2(r.acceleration)} m/s²` },
        {
          id: "formula",
          label: t("tr.pull.read.formula"),
          value: `${a2(r.force / totalOf(s))} m/s²`,
        },
        { id: "force", label: t("tr.pull.row.weight"), value: `${n3(r.force)} N` },
        { id: "tension", label: t("tr.pull.row.tension"), value: `${n3(r.tension)} N` },
        { id: "total", label: t("tr.pull.row.total"), value: `${kg(totalOf(s))} kg` },
        {
          id: "lands",
          label: t("tr.pull.read.lands"),
          value: r.lands === undefined ? t("tr.pull.read.never") : `${a2(r.lands)} s`,
        },
        { id: "fastest", label: t("tr.pull.read.fastest"), value: `${a2(r.fastest)} m/s` },
      ];
    },
    graphs: [
      {
        id: "force",
        name: t("tr.pull.force.name"),
        title: t("tr.pull.force.title"),
        xLabel: t("tr.pull.force.x"),
        yLabel: t("tr.graph.y"),
        xMax: 3.2,
        yMax: 4,
        line: forceLine,
        point: (s) => [withPull(s).force, acc(s)],
        curve: (s) => `${s.load} ${s.surface}`,
        caption: () => t("tr.pull.force.caption"),
        label: (s) => t("tr.pull.force.label", { x: a2(withPull(s).force), y: a2(acc(s)) }),
      },
      {
        id: "mass",
        name: t("tr.pull.mass.name"),
        title: t("tr.pull.mass.title"),
        xLabel: t("tr.pull.mass.x"),
        yLabel: t("tr.graph.y"),
        xMax: 1.3,
        yMax: 4,
        line: massLine,
        point: (s) => [1 / totalOf(s), acc(s)],
        curve: (s) => `${s.hanging} ${s.surface}`,
        caption: () => t("tr.pull.mass.caption"),
        label: (s) => t("tr.pull.mass.label", { x: a2(1 / totalOf(s)), y: a2(acc(s)) }),
      },
    ],
    walk: PULLED_WALK,
    prompts: [
      {
        id: "force",
        text: t("tr.pull.try.force"),
        found: (s, before) => s.pulled && gentler(s, before) !== undefined,
        why: (s, before) => {
          const b = gentler(s, before) ?? s;
          return t("tr.pull.try.force.why", {
            m0: b.hanging,
            m1: s.hanging,
            a0: a2(acc(b)),
            a1: a2(acc(s)),
          });
        },
      },
      {
        id: "mass",
        text: t("tr.pull.try.mass"),
        found: (s, before) => s.pulled && lighter(s, before) !== undefined,
        why: (s, before) => {
          const b = lighter(s, before) ?? s;
          return t("tr.pull.try.mass.why", {
            m0: kg(totalOf(b)),
            m1: kg(totalOf(s)),
            a0: a2(acc(b)),
            a1: a2(acc(s)),
          });
        },
      },
      {
        id: "stops",
        text: t("tr.pull.try.stops"),
        found: (s) =>
          s.pulled && pulledRunOf(s).how === "stopped" && pulledRunOf(s).lands !== undefined,
        why: (s) => t("tr.pull.try.stops.why", { loss: a2(withPull(s).loss) }),
      },
    ],
    why: t("tr.pull.why"),
    readout: (s) => t("tr.pull.readout", { g: s.hanging, a: a2(acc(s)) }),
  };
}
