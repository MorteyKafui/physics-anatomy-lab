"use client";

import { DecayFigure, MOST_DOTS, Nuclei, type DecayMoment } from "@pa/apparatus/radioactive-decay";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/radioactive-decay";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, Run, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  activityOf,
  arrivingOf,
  BACKGROUND,
  caughtOf,
  countedAt,
  curveAt,
  DEAD,
  DISTANCE,
  endOf,
  FRESH,
  HALF,
  halfOf,
  INITIAL,
  lambdaOf,
  leftAt,
  NUCLEI,
  rate,
  rateAt,
  rateCurve,
  showsOf,
  significant,
  SOURCES,
  whole,
  type DecayState,
  type Source,
} from "./model";
import { DECAY_PUZZLES } from "./puzzles";
import { DECAY_WALK } from "./walk";

/** A Geiger counter's click. */
const CLICK = [
  { frequency: 1500, gain: 1, decay: 0.006 },
  { frequency: 4200, gain: 0.7, decay: 0.004 },
];
/** The most clicks to a second: more run together in the ear, and would be a drone. */
const GAP = 45;

function Bench({ ctx }: { ctx: FigureContext<DecayState> }) {
  const { state: s, set, clock, sounds } = ctx;
  const heard = useRef({ counts: 0, when: 0 });
  const pace = useRef({ time: 0, phase: 0 });
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  useEffect(
    () =>
      clock.hear(() => {
        const counts = clock.mode === "held" ? 0 : countedAt(s, clock.time);
        const now = performance.now();
        if (clock.mode === "running" && counts > heard.current.counts) {
          if (sounds && now - heard.current.when > GAP) {
            sounds.play(CLICK, 0.16);
            heard.current.when = now;
          }
        }
        heard.current.counts = counts;
      }),
    [clock, s, sounds],
  );
  const moment = useCallback((): DecayMoment => {
    const held = clock.mode === "held";
    const time = held ? 0 : clock.time;
    const p = pace.current;
    if (time !== p.time)
      pace.current = {
        time,
        phase: p.phase + Math.sign(time - p.time) * Math.min(0.02, Math.abs(time - p.time)),
      };
    return {
      counts: whole(held ? 0 : countedAt(s, time)),
      rate: held ? "0.0 /s" : rate(rateAt(s, time)),
      // On a scale the eye can take in: from one a second to ten thousand.
      active:
        held || clock.over
          ? 0
          : Math.min(1, Math.max(0.04, Math.log10(1 + activityOf(s, time)) / 4)),
      phase: pace.current.phase,
    };
  }, [s, clock]);
  return (
    <DecayFigure
      distance={s.distance}
      hear={hear}
      moment={moment}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("rd.figure.label", { d: s.distance })}
      onSlide={(distance) => set({ ...s, distance: snap(distance, DISTANCE) })}
    />
  );
}
function Inside({ ctx }: { ctx: FigureContext<DecayState> }) {
  const { state: s, clock, hiding } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const moment = useCallback(() => {
    const left = leftAt(s, clock.mode === "held" ? 0 : clock.time);
    return {
      left: hiding ? s.nuclei : left,
      reads: hiding ? "" : t("rd.in.reads", { n: whole(left), all: whole(s.nuclei) }),
    };
  }, [s, clock, hiding]);
  return (
    <Nuclei
      nuclei={s.nuclei}
      seed={s.fresh}
      shown={Boolean(ctx.layers.nuclei) && !hiding}
      hear={hear}
      moment={moment}
      words={{
        title: t(hiding ? "rd.in.hidden" : "rd.in.title"),
        each: t("rd.in.each", { n: whole(s.nuclei / MOST_DOTS) }),
        left: t("rd.in.left"),
        gone: t("rd.in.gone"),
      }}
      label={t("rd.in.label")}
    />
  );
}

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const FAR = Array.from({ length: 37 }, (_, i) => 1 + i / 4);
const MOST = 5000;
const GRAPHS: readonly [Graph<DecayState>, ...Graph<DecayState>[]] = [
  {
    id: "distance",
    name: t("rd.graph.distance"),
    title: t("rd.graph.distance.title"),
    xLabel: t("rd.graph.distance.x"),
    yLabel: t("rd.graph.y"),
    xMax: DISTANCE.max,
    yMax: (s) => topFor(showsOf({ ...s, distance: DISTANCE.min })),
    line: (s) => FAR.map((distance) => [distance, showsOf({ ...s, distance })] as const),
    point: (s) => [s.distance, showsOf(s)],
    curve: (s) => `${halfOf(s)} ${s.nuclei}`,
    caption: () => t("rd.graph.distance.caption"),
    label: (s) => t("rd.graph.distance.label", { d: s.distance, r: rate(showsOf(s)) }),
  },
  {
    id: "missed",
    name: t("rd.graph.missed"),
    title: t("rd.graph.missed.title"),
    xLabel: t("rd.graph.missed.x"),
    yLabel: t("rd.graph.missed.y"),
    xMax: MOST,
    yMax: 3000,
    line: () =>
      Array.from({ length: 51 }, (_, i) => {
        const there = (MOST * i) / 50;
        return [there, there / (1 + there * DEAD)] as const;
      }),
    point: (s) => [Math.min(MOST, arrivingOf(s)), showsOf(s)],
    curve: () => "tube",
    caption: () => t("rd.graph.missed.caption"),
    label: (s) => t("rd.graph.missed.label", { a: rate(arrivingOf(s)), r: rate(showsOf(s)) }),
  },
];

const RUN: Run<DecayState> = {
  release: t("rd.run.release"),
  hold: t("rd.run.hold"),
  said: t("rd.run.said"),
  ends: { at: endOf, said: () => t("rd.run.end") },
  step: 1,
  span: endOf,
  time: {
    unit: "s",
    axis: t("rd.time.axis"),
    rates: [
      { rate: 1, label: t("rd.rate.one") },
      { rate: 10, label: t("rd.rate.ten") },
      { rate: 50, label: t("rd.rate.fifty") },
    ],
  },
  tracks: [
    {
      id: "left",
      name: t("rd.track.left"),
      title: t("rd.track.left.title"),
      yLabel: t("rd.track.left.y"),
      lines: [
        { name: t("rd.track.real"), at: leftAt },
        { name: t("rd.track.curve"), at: curveAt },
      ],
      range: (s) => [0, s.nuclei * 1.1],
      label: () => t("rd.track.left.label"),
    },
    {
      id: "rate",
      name: t("rd.track.rate"),
      title: t("rd.track.rate.title"),
      yLabel: t("rd.graph.y"),
      lines: [
        { name: t("rd.track.real"), at: rateAt },
        // While the half-life is a puzzle there is no curve to read it from.
        {
          name: t("rd.track.curve"),
          at: (s, time) => (s.source === "unmarked" ? Number.NaN : rateCurve(s, time)),
        },
      ],
      range: (s) => [0, topFor(1.3 * showsOf(s) + 1)],
      label: () => t("rd.track.rate.label"),
    },
  ],
};

// ---------- something to find ----------
const alike = (a: DecayState, b: DecayState, ...keys: (keyof DecayState)[]) =>
  keys.every((k) => a[k] === b[k]);
/** The same source with the tube half as far off, before this. */
const nearer = (s: DecayState, before: readonly DecayState[]) =>
  before.findLast((b) => alike(b, s, "source", "nuclei") && s.distance === 2 * b.distance);
const twin = (s: DecayState, before: readonly DecayState[]) =>
  before.findLast((b) => alike(b, s, "source", "nuclei", "distance") && b.fresh !== s.fresh);

export const RADIOACTIVE_DECAY: Simulation<DecayState> = {
  id: "radioactive-decay",
  name: t("rd.name"),
  subtitle: t("rd.on"),
  colour: "var(--pa-topic-modern)",
  question: t("rd.question"),
  lead: t("rd.lead"),
  initial: INITIAL,
  rate: 10,
  run: RUN,
  controls: [
    {
      kind: "number",
      id: "distance",
      label: t("rd.distance"),
      unit: "cm",
      unitName: t("rd.unit.cm"),
      spec: DISTANCE,
      note: (s) => t("rd.distance.note", { p: significant(caughtOf(s.distance) * 100, 2) }),
      get: (s) => s.distance,
      set: (s, v) => ({ ...s, distance: snap(v, DISTANCE) }),
    },
    {
      kind: "choice",
      id: "source",
      label: t("rd.source"),
      long: true,
      options: SOURCES.map((value) => ({
        value,
        label: t(`rd.source.${value}`, { h: HALF[value] }),
      })),
      get: (s) => s.source,
      set: (s, source) => ({ ...s, source: source as Source }),
    },
    {
      kind: "choice",
      id: "nuclei",
      label: t("rd.nuclei"),
      long: true,
      options: NUCLEI.map((n) => ({ value: String(n), label: whole(n) })),
      note: () => t("rd.nuclei.note"),
      get: (s) => String(s.nuclei),
      set: (s, n) => ({ ...s, nuclei: Number(n) }),
    },
  ],
  actions: [
    {
      id: "fresh",
      label: t("rd.fresh"),
      set: (s) => ({ ...s, fresh: (s.fresh % FRESH) + 1 }),
      said: () => t("rd.fresh.said"),
    },
  ],
  layers: [
    {
      id: "nuclei",
      label: t("rd.tool.nuclei"),
      on: true,
      tool: { icon: "waves", does: t("rd.tool.nuclei.does") },
    },
    { id: "labels", label: t("rd.layer.labels"), on: false },
  ],
  legend: (["source", "tube", "rail", "counter"] as const).map((group, i) => ({
    group,
    letter: "ABCD"[i]!,
    label: t(`rd.part.${group}`),
  })),
  watch: (s) => ({ value: halfOf(s).toFixed(1), unit: t("rd.watch") }),
  happens: happensOf,
  puzzles: DECAY_PUZZLES,
  readings: (s) => [
    { id: "half", label: t("rd.read.half"), value: `${halfOf(s).toFixed(1)} s` },
    { id: "lambda", label: t("rd.read.lambda"), value: `${significant(lambdaOf(s))} /s` },
    { id: "activity", label: t("rd.read.activity"), value: rate(activityOf(s)) },
    { id: "arrive", label: t("rd.read.arrive"), value: rate(arrivingOf(s)) },
    { id: "shows", label: t("rd.read.shows"), value: rate(showsOf(s)) },
    { id: "background", label: t("rd.read.background"), value: rate(BACKGROUND) },
    {
      id: "is",
      label: t("rd.read.is"),
      value: t(s.nuclei <= 200 ? "rd.is.few" : "rd.is.many"),
      status: true,
    },
  ],
  graphs: GRAPHS,
  walk: DECAY_WALK,
  prompts: [
    {
      id: "far",
      text: t("rd.try.far"),
      found: (s, before) => nearer(s, before) !== undefined,
      why: (s, before) =>
        t("rd.try.far.why", {
          from: rate(showsOf(nearer(s, before) ?? s)),
          to: rate(showsOf(s)),
        }),
    },
    {
      id: "few",
      text: t("rd.try.few"),
      found: (s) => s.nuclei === 20,
      why: () => t("rd.try.few.why"),
    },
    {
      id: "fresh",
      text: t("rd.try.fresh"),
      found: (s, before) => twin(s, before) !== undefined,
      why: () => t("rd.try.fresh.why"),
    },
    {
      id: "missed",
      text: t("rd.try.missed"),
      found: (s) => showsOf(s) < 0.8 * arrivingOf(s),
      why: (s) => t("rd.try.missed.why", { a: rate(arrivingOf(s)), r: rate(showsOf(s)) }),
    },
  ],
  why: t("rd.why"),
  timeNote: t("rd.time.note"),
  hint: t("rd.hint"),
  readout: (s) =>
    `${whole(s.nuclei)}, ${halfOf(s).toFixed(1)} s, ${s.distance.toFixed(1)} cm: ${rate(showsOf(s))}`,
  encode: (s) => ({
    of: s.source,
    n: String(s.nuclei),
    d: String(s.distance),
    run: String(s.fresh),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, otherwise: number) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : otherwise;
    };
    return {
      ...initial,
      source: SOURCES.find((x) => x === p.get("of")) ?? initial.source,
      nuclei: NUCLEI.find((n) => n === num("n", 0)) ?? initial.nuclei,
      distance: snap(num("d", initial.distance), DISTANCE),
      fresh: Math.min(FRESH, Math.max(1, Math.round(num("run", initial.fresh)))),
    };
  },
  same: (a, b) => alike(a, b, "source", "nuclei", "distance", "fresh", "secret"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** A source, a Geiger tube and a counter, and nuclei that decay by chance. */
export function RadioactiveDecay() {
  return <SimulationScreen sim={RADIOACTIVE_DECAY} />;
}
