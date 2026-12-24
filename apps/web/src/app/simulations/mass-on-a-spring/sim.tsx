"use client";

import { SpringFigure } from "@pa/apparatus/mass-on-a-spring";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  gOf,
  INITIAL,
  LOAD,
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
      g={gOf(state)}
      pull={state.pull / 100}
      pullMax={PULL.max / 100}
      time={time}
      hear={hear}
      layers={{
        rest: Boolean(ctx.layers.rest),
        forces: Boolean(ctx.layers.forces),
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
/** The same load on the same spring in the same place, pulled at most half as far. */
const gentler = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast(
    (b) =>
      b.load === s.load &&
      b.stiffness === s.stiffness &&
      b.place === s.place &&
      s.pull >= 2 * b.pull,
  );
const slower = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast((b) => b.stiffness === s.stiffness && periodRatio(s, b) >= 1.9);
const matched = (s: SpringState, before: readonly SpringState[]) =>
  before.findLast(
    (b) =>
      b.stiffness !== s.stiffness && b.load !== s.load && Math.abs(periodRatio(s, b) - 1) < 0.05,
  );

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
          { name: t("ms.track.stored"), at: (s, time) => motionOf(s, time).stored },
          { name: t("ms.track.total"), at: (s, time) => motionOf(s, time).total },
        ],
        range: (s) => [0, roof(readingsOf(s).energy * 1.1)],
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
      set: (s, load) => ({ ...s, load: snap(load, LOAD) }),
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
      set: (s, k) => ({ ...s, stiffness: Number(k) }),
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
      set: (s, place) => ({ ...s, place: PLACES.find((p) => p === place) ?? s.place }),
    },
  ],
  actions: [],
  layers: [
    { id: "rest", label: t("ms.layer.rest"), on: true },
    { id: "forces", label: t("ms.layer.forces"), on: false },
    { id: "labels", label: t("ms.layer.labels"), on: false },
  ],
  legend: [
    { group: "spring", letter: "A", label: t("ms.part.spring") },
    { group: "hanger", letter: "B", label: t("ms.part.hanger") },
    { group: "rule", letter: "C", label: t("ms.part.rule") },
    { group: "stand", letter: "D", label: t("ms.part.stand") },
  ],
  watch: (s) => ({ value: T(s), unit: t("ms.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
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
      yMax: 1.2,
      line: periodCurve,
      point: (s) => [s.load, readingsOf(s).period ** 2],
      curve: (s) => String(s.stiffness),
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
      yMax: 30,
      line: stretchCurve,
      point: (s) => [s.load, readingsOf(s).stretch],
      curve: (s) => `${s.stiffness} ${s.place}`,
      caption: () => t("ms.hang.caption"),
      label: (s) => t("ms.hang.label", { x: s.load, y: readingsOf(s).stretch.toFixed(1) }),
    },
  ],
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
          j: was.stiffness,
          b: s.load,
          k: s.stiffness,
          period: T(s),
        });
      },
    },
  ],
  why: t("ms.why", { g: SPRING_GRAMS }),
  timeNote: "",
  hint: t("ms.figure.hint"),
  readout: (s) => t("ms.readout", { m: s.load, period: T(s) }),
  encode: (s) => ({
    m: String(s.load),
    k: String(s.stiffness),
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
    return {
      load: m === undefined ? initial.load : snap(m, LOAD),
      stiffness: STIFFNESSES.find((x) => x === k) ?? initial.stiffness,
      pull: a === undefined ? initial.pull : snap(a, PULL),
      place: PLACES.find((x) => x === p.get("at")) ?? initial.place,
    };
  },
  same: (a, b) =>
    a.load === b.load && a.stiffness === b.stiffness && a.pull === b.pull && a.place === b.place,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function MassOnASpring() {
  return <SimulationScreen sim={MASS_ON_A_SPRING} />;
}
