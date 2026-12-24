"use client";

import {
  PULL_SETUP,
  PulledInside,
  TrolleyFigure,
  TrolleyInside,
} from "@pa/apparatus/trolley-on-a-ramp";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { forcesOf, happensOf, TROLLEY_CASES } from "./cases";
import {
  endOf,
  HANGING,
  INITIAL,
  LOAD,
  momentOf,
  PUSH,
  rampOf,
  readingsOf,
  roof,
  RUBBING,
  runOf,
  sineOf,
  SLOPE,
  slopeCurve,
  spanOf,
  squareCurve,
  squareOf,
  START,
  START_PULLED,
  SURFACES,
  type TrolleyState,
} from "./model";
import { pulledAlong, pulledRunOf, pulledWay, pullForces } from "./pulled";
import { TROLLEY_PUZZLES } from "./puzzles";
import { TROLLEY_WALK } from "./walk";

function Figure({ ctx }: { ctx: FigureContext<TrolleyState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return (
    <TrolleyFigure
      run={state.pulled ? pulledRunOf(state) : runOf(state)}
      slope={state.pulled ? 0 : rampOf(state).slope}
      pull={
        state.pulled
          ? { hanging: state.hanging / PULL_SETUP.disc, parcel: state.parcel !== undefined }
          : undefined
      }
      start={state.start / 100}
      slabs={state.load / LOAD.step}
      surface={state.surface}
      time={time}
      hear={hear}
      layers={{
        marks: Boolean(ctx.layers.marks),
        arrows: Boolean(ctx.layers.arrows),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t(state.pulled ? "tr.pull.figure.label" : "tr.figure.label")}
      valueText={t("tr.figure.value", { cm: state.start })}
      onStart={(m) => {
        const start = snap(m * 100, latest.current.pulled ? START_PULLED : START);
        if (start !== latest.current.start) set({ ...latest.current, start });
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

const FORCE_WORDS = {
  title: t("tr.in.title"),
  way: { down: t("tr.in.down"), up: t("tr.in.up"), still: t("tr.in.still") },
  weight: t("tr.in.weight"),
  along: t("tr.in.along"),
  into: t("tr.in.into"),
  alongShort: t("tr.in.alongShort"),
  intoShort: t("tr.in.intoShort"),
  normal: t("tr.in.normal"),
  friction: t("tr.in.friction"),
  resultant: t("tr.in.resultant"),
  none: t("tr.in.none"),
  newtons: (n: string) => t("tr.in.newtons", { n }),
};

/** Its forces beside the bench, by the same clock. */
function Forces({ ctx }: { ctx: FigureContext<TrolleyState> }) {
  const { state, clock } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return (
    <TrolleyInside
      run={runOf(state)}
      pushed={state.push > 0}
      forces={(way) => forcesOf(state, way)}
      slope={rampOf(state).slope}
      slabs={state.load / LOAD.step}
      surface={state.surface}
      time={time}
      hear={hear}
      words={FORCE_WORDS}
    />
  );
}

const PULL_WORDS = {
  title: t("tr.pull.in.title"),
  way: {
    pulled: t("tr.pull.in.pulled"),
    coasts: t("tr.pull.in.coasts"),
    still: t("tr.in.still"),
    stopped: t("tr.pull.in.stopped"),
  },
  tension: t("tr.pull.in.tension"),
  friction: t("tr.in.friction"),
  weight: t("tr.in.weight"),
  held: t("tr.pull.in.held"),
  landed: t("tr.pull.in.landed"),
  newtons: (n: string) => t("tr.in.newtons", { n }),
};

/** The same, for a trolley that is pulled: on it, and on what pulls it. */
function PullForces({ ctx }: { ctx: FigureContext<TrolleyState> }) {
  const { state, clock } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  const wayAt = useCallback((at: number | null) => pulledWay(state, at), [state]);
  return (
    <PulledInside
      forces={pullForces(state)}
      wayAt={wayAt}
      time={time}
      hear={hear}
      words={PULL_WORDS}
    />
  );
}

const a2 = (v: number) => v.toFixed(2);
const acc = (s: TrolleyState) => readingsOf(s).acceleration;
/** The same trolley on a ramp that gave it half the acceleration or less. */
const gentler = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast(
    (b) => b.surface === s.surface && b.slope < s.slope && acc(b) > 0 && acc(s) >= 2 * acc(b),
  );
/** The same ramp with at least 500 g less on the trolley. */
const lighter = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast((b) => b.slope === s.slope && b.surface === s.surface && s.load - b.load >= 500);

const ON_A_RAMP: Simulation<TrolleyState> = {
  id: "trolley-on-a-ramp",
  name: t("tr.name"),
  subtitle: t("tr.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("tr.question"),
  lead: t("tr.lead"),
  initial: INITIAL,
  rate: 1,
  run: {
    release: t("tr.release"),
    hold: t("tr.hold"),
    said: t("tr.said.release"),
    ends: {
      at: endOf,
      said: (s) => {
        const { how } = runOf(s);
        const r = readingsOf(s);
        return t(`tr.said.${how}` as MessageKey, { t: a2(r.time), v: a2(r.last) });
      },
    },
    step: 0.05,
    span: spanOf,
    stopwatch: true,
    tracks: [
      {
        id: "distance",
        name: t("tr.track.distance"),
        title: t("tr.track.distance.title"),
        yLabel: t("tr.track.distance.y"),
        lines: [{ name: t("tr.track.distance"), at: (s, time) => momentOf(s, time).x }],
        range: () => [0, 2],
        label: (s) => t("tr.track.distance.label", { cm: s.start, t: a2(readingsOf(s).time) }),
      },
      {
        id: "velocity",
        name: t("tr.track.velocity"),
        title: t("tr.track.velocity.title"),
        yLabel: t("tr.track.velocity.y"),
        lines: [{ name: t("tr.track.velocity"), at: (s, time) => momentOf(s, time).v }],
        range: (s) => {
          const top = roof(Math.max(readingsOf(s).last, s.push, 0.5));
          return [s.push > 0 ? -top : 0, top];
        },
        label: (s) => t("tr.track.velocity.label", { from: s.push, to: a2(readingsOf(s).last) }),
      },
      {
        id: "acceleration",
        name: t("tr.track.acceleration"),
        title: t("tr.track.acceleration.title"),
        yLabel: t("tr.track.acceleration.y"),
        lines: [{ name: t("tr.track.acceleration"), at: (s, time) => momentOf(s, time).a }],
        range: (s) => [0, roof(Math.max(readingsOf(s).slowing, 0.5) * 1.1)],
        label: (s) => t("tr.track.acceleration.label", { a: a2(acc(s)) }),
      },
      {
        id: "energy",
        bars: true,
        name: t("tr.track.energy"),
        title: t("tr.track.energy.title"),
        yLabel: t("tr.track.energy.y"),
        lines: [
          { name: t("tr.track.moving"), at: (s, time) => energyAt(s, time)?.moving ?? NaN },
          { name: t("tr.track.stored"), at: (s, time) => energyAt(s, time)?.stored ?? NaN },
          { name: t("tr.track.total"), at: (s, time) => energyAt(s, time)?.total ?? NaN },
        ],
        range: (s) => [0, roof(readingsOf(s).energy * 1.05)],
        label: (s) =>
          t("tr.track.energy.label", {
            e: a2(readingsOf(s).energy),
            lost: a2(readingsOf(s).lost),
          }),
      },
    ],
  },
  cases: TROLLEY_CASES,
  happens: happensOf,
  puzzles: TROLLEY_PUZZLES,
  controls: [
    {
      kind: "number",
      id: "slope",
      label: t("tr.slope"),
      unit: "°",
      unitName: t("tr.unit.degName"),
      spec: SLOPE,
      get: (s) => s.slope,
      set: (s, slope) => ({ ...s, slope: snap(slope, SLOPE) }),
    },
    {
      kind: "number",
      id: "push",
      label: t("tr.push"),
      unit: t("tr.unit.v"),
      unitName: t("tr.unit.vName"),
      spec: PUSH,
      note: (s) => t(s.push ? "tr.push.up" : "tr.push.none"),
      get: (s) => s.push,
      set: (s, push) => ({ ...s, push: snap(push, PUSH) }),
    },
    {
      kind: "number",
      id: "start",
      label: t("tr.start"),
      unit: t("tr.unit.cm"),
      unitName: t("tr.unit.cmName"),
      spec: START,
      get: (s) => s.start,
      set: (s, start) => ({ ...s, start: snap(start, START) }),
    },
    {
      kind: "number",
      id: "load",
      label: t("tr.load"),
      unit: t("tr.unit.g"),
      unitName: t("tr.unit.gName"),
      spec: LOAD,
      get: (s) => s.load,
      set: (s, load) => ({ ...s, load: snap(load, LOAD) }),
    },
    {
      kind: "choice",
      id: "pad",
      label: t("tr.pad"),
      options: SURFACES.map((value) => ({ value, label: t(`tr.pad.${value}` as MessageKey) })),
      note: (s) =>
        t(s.surface === "wheels" ? "tr.pad.wheels.note" : "tr.pad.note", {
          moving: RUBBING[s.surface].moving,
          holding: RUBBING[s.surface].holding,
        }),
      get: (s) => s.surface,
      set: (s, v) => ({ ...s, surface: SURFACES.find((x) => x === v) ?? s.surface }),
    },
  ],
  actions: [],
  layers: [
    {
      id: "marks",
      label: t("tr.tool.marks"),
      on: true,
      tool: { icon: "ruler", does: t("tr.tool.marks.does") },
    },
    {
      id: "forces",
      label: t("tr.tool.forces"),
      on: false,
      tool: { icon: "meter", does: t("tr.tool.forces.does") },
    },
    { id: "arrows", label: t("tr.layer.arrows"), on: true },
    { id: "labels", label: t("tr.layer.labels"), on: false },
  ],
  legend: [
    { group: "trolley", letter: "A", label: t("tr.part.trolley") },
    { group: "ramp", letter: "B", label: t("tr.part.ramp") },
    { group: "sensor", letter: "C", label: t("tr.part.sensor") },
    { group: "stand", letter: "D", label: t("tr.part.stand") },
  ],
  watch: (s) => ({ value: a2(acc(s)), unit: t("tr.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "a", label: t("tr.read.a"), value: `${a2(r.acceleration)} m/s²` },
      { id: "formula", label: t("tr.read.formula"), value: `${a2(r.formula)} m/s²` },
      {
        id: "slowing",
        label: t("tr.read.slowing"),
        value: s.push ? `${a2(r.slowing)} m/s²` : t("tr.read.notPushed"),
      },
      { id: "time", label: t("tr.read.time"), value: `${a2(r.time)} s` },
      { id: "last", label: t("tr.read.last"), value: `${a2(r.last)} m/s` },
      { id: "lost", label: t("tr.read.lost"), value: `${r.lost.toFixed(3)} J` },
    ];
  },
  graphs: [
    {
      id: "slope",
      name: t("tr.graph.name"),
      title: t("tr.graph.title"),
      xLabel: t("tr.graph.x"),
      yLabel: t("tr.graph.y"),
      xMax: 0.36,
      yMax: 3.5,
      line: slopeCurve,
      point: (s) => [sineOf(s), acc(s)],
      curve: (s) => `${s.surface} ${s.load}`,
      caption: () => t("tr.graph.caption"),
      label: (s) => t("tr.graph.label", { x: sineOf(s).toFixed(3), y: a2(acc(s)) }),
    },
    {
      id: "square",
      name: t("tr.square.name"),
      title: t("tr.square.title"),
      xLabel: t("tr.square.x"),
      yLabel: t("tr.square.y"),
      xMax: 1.7,
      yMax: 12,
      line: squareCurve,
      point: squareOf,
      curve: (s) => `${s.slope} ${s.surface} ${s.load}`,
      caption: () => t("tr.square.caption"),
      label: (s) => {
        const [x, y] = squareOf(s);
        return t("tr.square.label", { x: a2(x), y: a2(y) });
      },
    },
  ],
  walk: TROLLEY_WALK,
  prompts: [
    {
      id: "steeper",
      text: t("tr.try.steeper"),
      found: (s, before) => gentler(s, before) !== undefined,
      why: (s, before) => {
        const b = gentler(s, before) ?? s;
        return t("tr.try.steeper.why", {
          d0: b.slope,
          d1: s.slope,
          a0: a2(acc(b)),
          a1: a2(acc(s)),
        });
      },
    },
    {
      id: "heavier",
      text: t("tr.try.heavier"),
      found: (s, before) => lighter(s, before) !== undefined,
      why: (s, before) =>
        t("tr.try.heavier.why", { a0: a2(acc(lighter(s, before) ?? s)), a1: a2(acc(s)) }),
    },
    {
      id: "return",
      text: t("tr.try.return"),
      found: (s) => runOf(s).turns !== undefined && s.push >= 0.5,
      why: (s) => t("tr.try.return.why", { t: a2(runOf(s).turns ?? 0) }),
    },
    {
      id: "stays",
      text: t("tr.try.stays"),
      found: (s) => s.surface === "felt" && readingsOf(s).stays && s.slope >= 7,
      why: (s) => t("tr.try.stays.why", { deg: s.slope }),
    },
    {
      id: "grip",
      text: t("tr.try.grip"),
      // The last half degree before it slips.
      found: (s) =>
        s.surface === "wood" &&
        readingsOf(s).stays &&
        !readingsOf({ ...s, slope: s.slope + SLOPE.step }).stays,
      why: (s) =>
        t("tr.try.grip.why", {
          deg: s.slope,
          tan: Math.tan(rampOf(s).slope).toFixed(2),
          mu: RUBBING.wood.holding.toFixed(2),
        }),
    },
  ],
  why: t("tr.why"),
  timeNote: "",
  hint: t("tr.figure.hint"),
  readout: (s) => t("tr.readout", { deg: s.slope, a: a2(acc(s)) }),
  encode: (s) => ({
    deg: s.slope.toFixed(1),
    from: String(s.start),
    push: s.push.toFixed(1),
    load: String(s.load),
    under: s.surface,
    ...(s.pulled && { pull: String(s.hanging) }),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: Parameters<typeof snap>[1], or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const pulled = p.has("pull") || (initial.pulled && !p.has("deg"));
    return {
      pulled,
      hanging: num("pull", HANGING, initial.hanging),
      slope: num("deg", SLOPE, initial.slope),
      start: num("from", pulled ? START_PULLED : START, initial.start),
      push: num("push", PUSH, initial.push),
      load: num("load", LOAD, initial.load),
      // Links made while felt was the only pad said so with pad=1.
      surface:
        SURFACES.find((x) => x === p.get("under")) ??
        (p.get("pad") === "1" ? "felt" : initial.surface),
    };
  },
  same: (a, b) =>
    a.slope === b.slope &&
    a.start === b.start &&
    a.push === b.push &&
    a.load === b.load &&
    a.surface === b.surface &&
    a.pulled === b.pulled &&
    a.hanging === b.hanging &&
    a.parcel === b.parcel,
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) =>
    !ctx.layers.forces ? null : ctx.state.pulled ? <PullForces ctx={ctx} /> : <Forces ctx={ctx} />,
};

function energyAt(s: TrolleyState, time: number) {
  const { e } = momentOf(s, time);
  return typeof e === "number" ? undefined : e;
}

/** The same trolley on a level track, pulled by a hanging mass: Newton's second law, and his first. */
const PULLED = pulledAlong(ON_A_RAMP);
export const TROLLEY_ON_A_RAMP: Simulation<TrolleyState> = {
  ...ON_A_RAMP,
  forms: { all: [ON_A_RAMP, PULLED], of: (s) => (s.pulled ? PULLED : ON_A_RAMP) },
};

export function TrolleyOnARamp() {
  return <SimulationScreen sim={TROLLEY_ON_A_RAMP} />;
}
