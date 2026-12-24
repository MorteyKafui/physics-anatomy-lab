"use client";

import { TrolleyFigure } from "@pa/apparatus/trolley-on-a-ramp";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  endOf,
  INITIAL,
  LOAD,
  momentOf,
  PUSH,
  rampOf,
  readingsOf,
  roof,
  runOf,
  sineOf,
  SLOPE,
  slopeCurve,
  spanOf,
  squareCurve,
  squareOf,
  START,
  type TrolleyState,
} from "./model";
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
      run={runOf(state)}
      slope={rampOf(state).slope}
      start={state.start / 100}
      slabs={state.load / LOAD.step}
      pad={state.pad}
      time={time}
      hear={hear}
      layers={{
        marks: Boolean(ctx.layers.marks),
        arrows: Boolean(ctx.layers.arrows),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("tr.figure.label")}
      valueText={t("tr.figure.value", { cm: state.start })}
      onStart={(m) => {
        const start = snap(m * 100, START);
        if (start !== latest.current.start) set({ ...latest.current, start });
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

const a2 = (v: number) => v.toFixed(2);
const acc = (s: TrolleyState) => readingsOf(s).acceleration;
/** The same trolley on a ramp that gave it half the acceleration or less. */
const gentler = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast(
    (b) => b.pad === s.pad && b.slope < s.slope && acc(b) > 0 && acc(s) >= 2 * acc(b),
  );
/** The same ramp with at least 500 g less on the trolley. */
const lighter = (s: TrolleyState, before: readonly TrolleyState[]) =>
  before.findLast((b) => b.slope === s.slope && b.pad === s.pad && s.load - b.load >= 500);

export const TROLLEY_ON_A_RAMP: Simulation<TrolleyState> = {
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
      options: [
        { value: "wheels", label: t("tr.pad.wheels") },
        { value: "felt", label: t("tr.pad.felt") },
      ],
      get: (s) => (s.pad ? "felt" : "wheels"),
      set: (s, v) => ({ ...s, pad: v === "felt" }),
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
      curve: (s) => `${s.pad} ${s.load}`,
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
      curve: (s) => `${s.slope} ${s.pad} ${s.load}`,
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
      found: (s) => s.pad && readingsOf(s).stays && s.slope >= 7,
      why: (s) => t("tr.try.stays.why", { deg: s.slope }),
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
    pad: s.pad ? "1" : "0",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: Parameters<typeof snap>[1], or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    return {
      slope: num("deg", SLOPE, initial.slope),
      start: num("from", START, initial.start),
      push: num("push", PUSH, initial.push),
      load: num("load", LOAD, initial.load),
      pad: p.get("pad") === "1",
    };
  },
  same: (a, b) =>
    a.slope === b.slope &&
    a.start === b.start &&
    a.push === b.push &&
    a.load === b.load &&
    a.pad === b.pad,
  figure: (ctx) => <Figure ctx={ctx} />,
};

function energyAt(s: TrolleyState, time: number) {
  const { e } = momentOf(s, time);
  return typeof e === "number" ? undefined : e;
}

export function TrolleyOnARamp() {
  return <SimulationScreen sim={TROLLEY_ON_A_RAMP} />;
}
