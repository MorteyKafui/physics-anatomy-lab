"use client";

import {
  IceFigure,
  IceInside,
  type IceInsideMoment,
  type IceMoment,
} from "@pa/apparatus/ice-to-steam";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ice-to-steam";
import { useCallback, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, NumberControl, Run, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  beginsAt,
  bookBoils,
  bookOf,
  boils,
  degrees,
  dialOf,
  endOf,
  hottest,
  INITIAL,
  kilojoules,
  lossOf,
  MASS,
  minutes,
  momentOf,
  needs,
  POWER,
  powerOf,
  START,
  type IceState,
} from "./model";
import { ICE_PUZZLES } from "./puzzles";
import { ICE_WALK } from "./walk";

/** What is drawn when the mass is a puzzle: as much as any beaker has. */
const DRAWN = 200;

function useMoment(ctx: FigureContext<IceState>) {
  const { state: s, clock, hiding } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  // Bubbles and molecules only show that they move, so however fast time runs they go gently.
  const pace = useRef({ time: 0, phase: 0 });
  const now = useCallback((): IceMoment & IceInsideMoment => {
    const time = clock.mode === "held" ? 0 : clock.time;
    const p = pace.current;
    if (time !== p.time)
      pace.current = {
        time,
        phase: p.phase + Math.sign(time - p.time) * Math.min(0.035, Math.abs(time - p.time)),
      };
    const m = momentOf(s, time);
    const total = m.ice + m.water + m.steam;
    const drawn = hiding ? DRAWN : s.mass;
    const boil =
      m.stage === "boiling" && clock.mode !== "held" && !clock.over
        ? Math.min(1, 0.25 + (s.power - lossOf(s) * 80) / 400)
        : 0;
    return {
      ice: (m.ice / total) * drawn,
      water: (m.water / total) * drawn,
      boil,
      phase: pace.current.phase,
      temperature: degrees(m.temperature),
      energy: kilojoules(m.given / 1e3),
      melted: 1 - m.ice / total,
      boiled: m.steam / total,
      reads: hiding
        ? degrees(m.temperature)
        : t("is.in.reads", {
            t: degrees(m.temperature),
            i: (m.ice * 1e3).toFixed(0),
            w: (m.water * 1e3).toFixed(0),
            s: (m.steam * 1e3).toFixed(0),
          }),
    } as IceMoment & IceInsideMoment;
  }, [s, clock, hiding]);
  // Two views hear the clock; each has a pace of its own, so neither drives the other's on.
  return { hear, now };
}

function Bench({ ctx }: { ctx: FigureContext<IceState> }) {
  const { state: s, set } = ctx;
  const { hear, now } = useMoment(ctx);
  return (
    <IceFigure
      mass={ctx.hiding ? DRAWN : s.mass}
      power={`${s.power} W`}
      dial={dialOf(s.power)}
      lagged={s.lagged}
      hear={hear}
      moment={now}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("is.figure.label", { p: s.power, t: degrees(s.start) })}
      onDial={(dial) => set({ ...s, power: snap(powerOf(dial), POWER) })}
    />
  );
}
function Inside({ ctx }: { ctx: FigureContext<IceState> }) {
  const { hear, now } = useMoment(ctx);
  return (
    <IceInside
      shown={Boolean(ctx.layers.molecules)}
      hear={hear}
      moment={now}
      words={{
        title: t("is.in.title"),
        ice: t("is.in.ice"),
        water: t("is.in.water"),
        steam: t("is.in.steam"),
      }}
      label={t("is.in.label")}
    />
  );
}

// ---------- controls ----------
type Numbered = "power" | "mass" | "start";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = { power: POWER, mass: MASS, start: START };
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  note?: (s: IceState) => string,
): NumberControl<IceState> => ({
  kind: "number",
  id,
  label: t(`is.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  ...(note && { note }),
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
});

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const GRAPHS: readonly [Graph<IceState>, ...Graph<IceState>[]] = [
  {
    id: "hottest",
    name: t("is.graph.hottest"),
    title: t("is.graph.hottest.title"),
    xLabel: t("is.graph.hottest.x"),
    yLabel: t("is.graph.hottest.y"),
    xMax: 200,
    yMax: 120,
    line: (s) => {
      const edge = lossOf(s) * 80;
      return [
        [0, hottest({ ...s, power: 0 })],
        [edge, 100],
        [200, 100],
      ];
    },
    point: (s) => [Math.min(200, s.power), hottest(s)],
    curve: (s) => `${s.lagged}`,
    caption: () => t("is.graph.hottest.caption"),
    label: (s) => t("is.graph.hottest.label", { p: s.power, t: degrees(hottest(s)) }),
  },
  {
    id: "needs",
    name: t("is.graph.needs"),
    title: t("is.graph.needs.title"),
    xLabel: t("is.graph.needs.x"),
    yLabel: t("is.graph.needs.y"),
    xMax: MASS.max,
    yMax: 1000,
    line: (s) => [
      [0, 0],
      [MASS.max, needs({ ...s, mass: MASS.max }).all],
    ],
    point: (s) => [s.mass, needs(s).all],
    curve: (s) => `${s.start}`,
    caption: () => t("is.graph.needs.caption"),
    label: (s) => t("is.graph.needs.label", { m: s.mass, q: needs(s).all.toFixed(0) }),
  },
];

const RUN: Run<IceState> = {
  release: t("is.run.release"),
  hold: t("is.run.hold"),
  said: t("is.run.said"),
  ends: {
    at: endOf,
    said: (s) =>
      boils(s) ? t("is.run.end.gone") : t("is.run.end.never", { t: degrees(hottest(s)) }),
  },
  step: 0.5,
  span: endOf,
  time: {
    unit: "min",
    axis: t("is.time.axis"),
    rates: [
      { rate: 1, label: t("is.rate.one") },
      { rate: 5, label: t("is.rate.five") },
      { rate: 20, label: t("is.rate.twenty") },
    ],
  },
  tracks: [
    {
      id: "temperature",
      name: t("is.track.temperature"),
      title: t("is.track.temperature.title"),
      yLabel: t("is.track.temperature.y"),
      lines: [
        { name: t("is.track.real"), at: (s, time) => momentOf(s, time).temperature },
        { name: t("is.track.book"), at: (s, time) => bookOf(s, time).temperature },
      ],
      range: (s) => [Math.min(-10, s.start - (s.start % 10 && 10 + (s.start % 10))), 120],
      label: (s) => t(boils(s) ? "is.track.temperature.boils" : "is.track.temperature.never"),
    },
    {
      id: "heat",
      bars: true,
      name: t("is.track.heat"),
      title: t("is.track.heat.title"),
      yLabel: t("is.track.heat.y"),
      lines: [
        {
          name: t("is.track.warming"),
          at: (s, time) => {
            const m = momentOf(s, time);
            return (m.iceWarmed + m.waterWarmed) / 1e3;
          },
        },
        { name: t("is.track.melting"), at: (s, time) => momentOf(s, time).melted / 1e3 },
        { name: t("is.track.boiling"), at: (s, time) => momentOf(s, time).boiled / 1e3 },
        { name: t("is.track.lost"), at: (s, time) => momentOf(s, time).lost / 1e3 },
      ],
      sum: t("is.track.sum"),
      range: (s) => [-50, topFor(momentOf(s, endOf(s)).given / 1e3)],
      label: () => t("is.track.heat.label"),
    },
    {
      id: "grams",
      name: t("is.track.grams"),
      title: t("is.track.grams.title"),
      yLabel: t("is.track.grams.y"),
      lines: [
        { name: t("is.in.ice"), at: (s, time) => momentOf(s, time).ice * 1e3 },
        { name: t("is.in.water"), at: (s, time) => momentOf(s, time).water * 1e3 },
        { name: t("is.in.steam"), at: (s, time) => momentOf(s, time).steam * 1e3 },
      ],
      range: () => [0, 350],
      label: () => t("is.track.grams.label"),
    },
  ],
};

// ---------- something to find ----------
const alike = (a: IceState, b: IceState, ...keys: (keyof IceState)[]) =>
  keys.every((k) => a[k] === b[k]);
/** The same with half the ice, before this. */
const half = (s: IceState, before: readonly IceState[]) =>
  boils(s)
    ? before.findLast((b) => alike(b, s, "start", "power", "lagged") && s.mass === 2 * b.mass)
    : undefined;
/** The same heater and ice, unwrapped, which never boiled. */
const cold = (s: IceState, before: readonly IceState[]) =>
  s.lagged && boils(s)
    ? before.findLast((b) => alike(b, s, "power", "mass", "start") && !b.lagged && !boils(b))
    : undefined;

export const ICE_TO_STEAM: Simulation<IceState> = {
  id: "ice-to-steam",
  name: t("is.name"),
  subtitle: t("is.on"),
  colour: "var(--pa-topic-heat)",
  question: t("is.question"),
  lead: t("is.lead"),
  initial: INITIAL,
  rate: 1,
  run: RUN,
  controls: [
    number("power", "W", t("is.unit.w"), (s) =>
      boils(s) ? "" : t("is.power.never", { t: degrees(hottest(s)) }),
    ),
    number("mass", "g", t("is.unit.g")),
    number("start", "°C", t("is.unit.c")),
    {
      kind: "choice",
      id: "beaker",
      label: t("is.beaker"),
      options: (["bare", "lagged"] as const).map((value) => ({
        value,
        label: t(`is.beaker.${value}`),
      })),
      note: (s) => t("is.beaker.note", { w: (lossOf(s) * 80).toFixed(0) }),
      get: (s) => (s.lagged ? "lagged" : "bare"),
      set: (s, v) => ({ ...s, lagged: v === "lagged" }),
    },
  ],
  actions: [],
  layers: [
    {
      id: "molecules",
      label: t("is.tool.molecules"),
      on: true,
      tool: { icon: "waves", does: t("is.tool.molecules.does") },
    },
    { id: "labels", label: t("is.layer.labels"), on: false },
  ],
  legend: (["supply", "heater", "beaker", "thermometer", "stand"] as const).map((group, i) => ({
    group,
    letter: "ABCDE"[i]!,
    label: t(`is.part.${group}`),
  })),
  watch: (s) =>
    boils(s)
      ? { value: beginsAt(s, "boiling").toFixed(1), unit: t("is.watch") }
      : { value: hottest(s).toFixed(0), unit: t("is.watch.never") },
  happens: happensOf,
  puzzles: ICE_PUZZLES,
  readings: (s) => {
    const when = (v: number) => (Number.isFinite(v) ? minutes(v) : t("is.never"));
    return [
      { id: "melts", label: t("is.read.melts"), value: when(beginsAt(s, "melting")) },
      { id: "melted", label: t("is.read.melted"), value: when(beginsAt(s, "water")) },
      { id: "boils", label: t("is.read.boils"), value: when(beginsAt(s, "boiling")) },
      { id: "gone", label: t("is.read.gone"), value: when(beginsAt(s, "gone")) },
      { id: "book", label: t("is.read.book"), value: minutes(bookBoils(s)) },
      { id: "all", label: t("is.read.all"), value: kilojoules(needs(s).all) },
      {
        id: "is",
        label: t("is.read.is"),
        value: t(boils(s) ? "is.is.boils" : "is.is.never", { t: degrees(hottest(s)) }),
        status: true,
      },
    ];
  },
  graphs: GRAPHS,
  walk: ICE_WALK,
  prompts: [
    {
      id: "weak",
      text: t("is.try.weak"),
      found: (s) => !boils(s) && !s.lagged,
      why: (s) =>
        t("is.try.weak.why", {
          t: degrees(hottest(s)),
          p: s.power,
        }),
    },
    {
      id: "wrap",
      text: t("is.try.wrap"),
      found: (s, before) => cold(s, before) !== undefined,
      why: (s) => t("is.try.wrap.why", { w: (lossOf(s) * 80).toFixed(0), p: s.power }),
    },
    {
      id: "twice",
      text: t("is.try.twice"),
      found: (s, before) => half(s, before) !== undefined,
      why: (s, before) =>
        t("is.try.twice.why", {
          from: minutes(beginsAt(half(s, before) ?? s, "gone")),
          to: minutes(beginsAt(s, "gone")),
        }),
    },
  ],
  why: t("is.why"),
  timeNote: t("is.time.note"),
  hint: t("is.hint"),
  readout: (s) =>
    `${s.mass} g, ${degrees(s.start)}, ${s.power} W: ${boils(s) ? minutes(beginsAt(s, "boiling")) : t("is.never")}`,
  encode: (s) => ({
    p: String(s.power),
    m: String(s.mass),
    t: String(s.start),
    beaker: s.lagged ? "lagged" : "bare",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, id: Numbered) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
    };
    return {
      power: num("p", "power"),
      mass: num("m", "mass"),
      start: num("t", "start"),
      lagged: p.get("beaker") === "lagged",
    };
  },
  same: (a, b) => alike(a, b, "power", "mass", "start", "lagged"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** Ice on a heater, until it has melted, boiled and gone. */
export function IceToSteam() {
  return <SimulationScreen sim={ICE_TO_STEAM} />;
}
