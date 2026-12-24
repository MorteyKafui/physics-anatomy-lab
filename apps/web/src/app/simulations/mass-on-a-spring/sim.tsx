"use client";

import { SpringFigure } from "@pa/apparatus/mass-on-a-spring";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf, SPRING_CASES } from "./cases";
import {
  BRAKES,
  fitted,
  gOf,
  INITIAL,
  JOINS,
  LOAD,
  mostOf,
  motionOf,
  periodCurve,
  PLACES,
  PULL,
  readingsOf,
  roof,
  springOf,
  SPRING_GRAMS,
  STIFFNESSES,
  stretchCurve,
  type SpringState,
} from "./model";
import { SPRING_PUZZLES } from "./puzzles";
import { SPRING_WALK } from "./walk";

const placeName = (id: string) => t(`ms.place.${id}` as MessageKey);

function Figure({ ctx }: { ctx: FigureContext<SpringState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return (
    <SpringFigure
      spring={springOf(state)}
      join={state.join}
      brake={state.brake}
      can={state.can}
      g={gOf(state)}
      pull={state.pull / 100}
      pullMax={PULL.max / 100}
      time={time}
      hear={hear}
      layers={{
        rest: Boolean(ctx.layers.rest),
        stretch: Boolean(ctx.layers.stretch),
        forces: Boolean(ctx.layers.forces),
        velocity: Boolean(ctx.layers.velocity),
        acceleration: Boolean(ctx.layers.acceleration),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("ms.figure.label")}
      valueText={t("ms.figure.value", { cm: state.pull.toFixed(1) })}
      onPull={(m) => {
        const pull = snap(m * 100, PULL);
        if (pull !== latest.current.pull) set({ ...latest.current, pull });
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

const periodRatio = (a: SpringState, b: SpringState) => readingsOf(a).period / readingsOf(b).period;
/** How stiff all its springs are together. */
const joint = (s: SpringState) => readingsOf(s).joint;
/** The same load on the same spring in the same place, pulled at most half as far. */
const gentler = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast(
    (b) =>
      b.load === s.load && joint(b) === joint(s) && b.place === s.place && s.pull >= 2 * b.pull,
  );
const slower = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast((b) => joint(b) === joint(s) && periodRatio(s, b) >= 1.9);
const matched = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast(
    (b) => joint(b) !== joint(s) && b.load !== s.load && Math.abs(periodRatio(s, b) - 1) < 0.05,
  );

/** One of the same springs with the same load, before a second was hung beside it. */
const single = (s: SpringState, before: readonly SpringState[]) =>
  s.join === "parallel"
    ? before.findLast((b) => b.join === "one" && b.load === s.load && b.stiffness === s.stiffness)
    : undefined;

const T = (s: SpringState) => readingsOf(s).period.toFixed(2);

export const MASS_ON_A_SPRING: Simulation<SpringState> = {
  id: "mass-on-a-spring",
  name: t("ms.name"),
  subtitle: t("ms.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("ms.question"),
  lead: t("ms.lead"),
  initial: INITIAL,
  rate: 1,
  run: {
    release: t("ms.release"),
    hold: t("ms.hold"),
    said: t("ms.said.release"),
    step: 0.02,
    span: 5,
    stopwatch: true,
    tracks: [
      {
        id: "place",
        name: t("ms.track.place"),
        title: t("ms.track.place.title"),
        yLabel: t("ms.track.place.y"),
        lines: [{ name: t("ms.track.place"), at: (s, time) => motionOf(s, time).x }],
        range: () => [-6, 6],
        label: (s) => t("ms.track.place.label", { cm: s.pull.toFixed(1), period: T(s) }),
      },
      {
        id: "speed",
        name: t("ms.track.speed"),
        title: t("ms.track.speed.title"),
        yLabel: t("ms.track.speed.y"),
        lines: [{ name: t("ms.track.speed"), at: (s, time) => motionOf(s, time).v }],
        range: (s) => {
          const top = roof(readingsOf(s).fastest);
          return [-top, top];
        },
        label: (s) => t("ms.track.speed.label", { v: readingsOf(s).fastest.toFixed(0) }),
      },
      {
        id: "energy",
        bars: true,
        name: t("ms.track.energy"),
        title: t("ms.track.energy.title"),
        yLabel: t("ms.track.energy.y"),
        lines: [
          { name: t("ms.track.moving"), at: (s, time) => motionOf(s, time).moving },
          { name: t("ms.track.spring"), at: (s, time) => motionOf(s, time).spring },
          { name: t("ms.track.height"), at: (s, time) => motionOf(s, time).height },
          { name: t("ms.track.heat"), at: (s, time) => motionOf(s, time).heat },
        ],
        sum: t("ms.track.total"),
        range: (s) => [0, roof(motionOf(s, 0).total * 1.1)],
        label: (s) => t("ms.track.energy.label", { e: readingsOf(s).energy.toFixed(1) }),
      },
    ],
  },
  controls: [
    {
      kind: "number",
      id: "load",
      label: t("ms.load"),
      unit: t("ms.unit.g"),
      unitName: t("ms.unit.gName"),
      spec: LOAD,
      get: (s) => s.load,
      note: (s) => {
        const most = mostOf(s);
        return most < LOAD.max ? t("ms.load.most", { g: most }) : t("ms.load.note");
      },
      set: (s, load) => fitted({ ...s, can: false, load: snap(load, LOAD) }),
    },
    {
      kind: "choice",
      id: "spring",
      label: t("ms.spring"),
      options: STIFFNESSES.map((k) => ({
        value: String(k),
        label: t(`ms.spring.${k}` as MessageKey),
      })),
      note: (s) => t("ms.spring.note", { k: s.stiffness }),
      get: (s) => String(s.stiffness),
      set: (s, k) => fitted({ ...s, stiffness: Number(k) }),
    },
    {
      kind: "number",
      id: "pull",
      label: t("ms.pull"),
      unit: t("ms.unit.cm"),
      unitName: t("ms.unit.cmName"),
      spec: PULL,
      get: (s) => s.pull,
      set: (s, pull) => ({ ...s, pull: snap(pull, PULL) }),
    },
    {
      kind: "choice",
      id: "place",
      label: t("ms.place"),
      options: PLACES.map((id) => ({ value: id, label: placeName(id) })),
      note: (s) => t("ms.place.note", { g: gOf(s).toFixed(2) }),
      get: (s) => s.place,
      set: (s, place) => fitted({ ...s, place: PLACES.find((p) => p === place) ?? s.place }),
    },
    {
      kind: "choice",
      id: "brake",
      label: t("ms.brake"),
      options: BRAKES.map((id) => ({ value: id, label: t(`ms.brake.${id}` as MessageKey) })),
      note: (s) => t(s.brake === "none" ? "ms.brake.air" : "ms.brake.note"),
      get: (s) => s.brake,
      set: (s, brake) => ({ ...s, brake: BRAKES.find((b) => b === brake) ?? s.brake }),
    },
  ],
  actions: [],
  layers: [
    { id: "rest", label: t("ms.layer.rest"), on: true },
    { id: "stretch", label: t("ms.layer.stretch"), on: false },
    { id: "forces", label: t("ms.layer.forces"), on: false },
    { id: "velocity", label: t("ms.layer.velocity"), on: false },
    { id: "acceleration", label: t("ms.layer.acceleration"), on: false },
    { id: "labels", label: t("ms.layer.labels"), on: false },
  ],
  legend: [
    { group: "spring", letter: "A", label: t("ms.part.spring") },
    { group: "hanger", letter: "B", label: t("ms.part.hanger") },
    { group: "rule", letter: "C", label: t("ms.part.rule") },
    { group: "stand", letter: "D", label: t("ms.part.stand") },
    { group: "brake", letter: "E", label: t("ms.part.brake") },
  ],
  watch: (s) => ({ value: T(s), unit: t("ms.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "joint", label: t("ms.read.joint"), value: `${r.joint} N/m` },
      { id: "period", label: t("ms.read.period"), value: `${r.period.toFixed(3)} s` },
      { id: "frequency", label: t("ms.read.frequency"), value: `${r.frequency.toFixed(2)} Hz` },
      { id: "light", label: t("ms.read.light"), value: `${r.light.toFixed(3)} s` },
      { id: "stretch", label: t("ms.read.stretch"), value: `${r.stretch.toFixed(1)} cm` },
      { id: "weight", label: t("ms.read.weight"), value: `${r.weight.toFixed(2)} N` },
      { id: "fastest", label: t("ms.read.fastest"), value: `${r.fastest.toFixed(0)} cm/s` },
      { id: "energy", label: t("ms.read.energy"), value: `${r.energy.toFixed(1)} mJ` },
    ];
  },
  graphs: [
    {
      id: "period",
      name: t("ms.graph.name"),
      title: t("ms.graph.title"),
      xLabel: t("ms.graph.x"),
      yLabel: t("ms.graph.y"),
      xMax: 420,
      yMax: (s) => (s.join === "series" ? 2.4 : 1.2),
      line: periodCurve,
      point: (s) => [s.load, readingsOf(s).period ** 2],
      curve: (s) => String(joint(s)),
      caption: () => t("ms.graph.caption"),
      label: (s) => t("ms.graph.label", { x: s.load, y: (readingsOf(s).period ** 2).toFixed(3) }),
    },
    {
      id: "stretch",
      name: t("ms.hang.name"),
      title: t("ms.hang.title"),
      xLabel: t("ms.graph.x"),
      yLabel: t("ms.hang.y"),
      xMax: 420,
      yMax: (s) => (s.join === "series" ? 60 : 30),
      line: stretchCurve,
      point: (s) => [s.load, readingsOf(s).stretch],
      curve: (s) => `${joint(s)} ${s.place}`,
      caption: () => t("ms.hang.caption"),
      label: (s) => t("ms.hang.label", { x: s.load, y: readingsOf(s).stretch.toFixed(1) }),
    },
  ],
  cases: SPRING_CASES,
  happens: happensOf,
  puzzles: SPRING_PUZZLES,
  walk: SPRING_WALK,
  prompts: [
    {
      id: "slower",
      text: t("ms.try.slower"),
      found: (s, before) => slower(s, before) !== undefined,
      why: (s, before) => {
        const was = slower(s, before) ?? s;
        return t("ms.try.slower.why", { a: was.load, b: s.load, from: T(was), to: T(s) });
      },
    },
    {
      id: "pull",
      text: t("ms.try.pull"),
      found: (s, before) => gentler(s, before) !== undefined,
      why: (s) => t("ms.try.pull.why", { period: T(s) }),
    },
    {
      id: "away",
      text: t("ms.try.away"),
      found: (s) => s.place === "moon",
      why: (s) =>
        t("ms.try.away.why", {
          period: T(s),
          cm: (readingsOf({ ...s, place: "earth" }).stretch - readingsOf(s).stretch).toFixed(1),
        }),
    },
    {
      id: "match",
      text: t("ms.try.match"),
      found: (s, before) => matched(s, before) !== undefined,
      why: (s, before) => {
        const was = matched(s, before) ?? s;
        return t("ms.try.match.why", {
          a: was.load,
          j: joint(was),
          b: s.load,
          k: joint(s),
          period: T(s),
        });
      },
    },
    {
      id: "second",
      text: t("ms.try.second"),
      found: (s, before) => single(s, before) !== undefined,
      why: (s, before) =>
        t("ms.try.second.why", {
          j: s.stiffness,
          k: joint(s),
          from: T(single(s, before) ?? { ...s, join: "one" }),
          to: T(s),
        }),
    },
  ],
  why: t("ms.why", { g: SPRING_GRAMS }),
  timeNote: "",
  hint: t("ms.figure.hint"),
  readout: (s) => t("ms.readout", { m: s.load, period: T(s) }),
  encode: (s) => ({
    m: String(s.load),
    k: String(s.stiffness),
    by: s.join,
    slow: s.brake,
    a: s.pull.toFixed(1),
    at: s.place,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const [m, k, a] = ["m", "k", "a"].map(num);
    return fitted({
      load: m === undefined ? initial.load : snap(m, LOAD),
      join: JOINS.find((x) => x === p.get("by")) ?? initial.join,
      brake: BRAKES.find((x) => x === p.get("slow")) ?? initial.brake,
      can: false,
      stiffness: STIFFNESSES.find((x) => x === k) ?? initial.stiffness,
      pull: a === undefined ? initial.pull : snap(a, PULL),
      place: PLACES.find((x) => x === p.get("at")) ?? initial.place,
    });
  },
  same: (a, b) =>
    a.load === b.load &&
    a.stiffness === b.stiffness &&
    a.join === b.join &&
    a.brake === b.brake &&
    a.can === b.can &&
    a.pull === b.pull &&
    a.place === b.place,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function MassOnASpring() {
  return <SimulationScreen sim={MASS_ON_A_SPRING} />;
}
