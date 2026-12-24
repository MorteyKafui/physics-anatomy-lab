"use client";

import { LauncherFigure } from "@pa/apparatus/projectile-launcher";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf, LAUNCH_CASES } from "./cases";
import {
  ANGLE,
  BALL_IDS,
  BALLS,
  endOf,
  fastestOf,
  fitted,
  flightOf,
  freeOf,
  furthestOf,
  gOf,
  HEIGHT,
  INITIAL,
  metOf,
  PLACES,
  rangeCurve,
  readingsOf,
  sharesOf,
  SPANS,
  SPEED,
  targetOf,
  TARGETS,
  type LaunchState,
} from "./model";
import { LAUNCH_PUZZLES } from "./puzzles";
import { LAUNCH_WALK } from "./walk";

function Figure({ ctx }: { ctx: FigureContext<LaunchState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  // The launches before this one, newest last: each is kept as it is loaded again.
  const flown = useRef<LaunchState | null>(null);
  const past = useRef<readonly LaunchState[]>([]);
  const hear = useCallback(
    (draw: () => void) =>
      clock.hear(() => {
        if (clock.mode !== "held") flown.current ??= latest.current;
        else if (flown.current) {
          const last = flown.current;
          flown.current = null;
          past.current = [...past.current.filter((s) => !same(s, last)), last].slice(-EARLIER);
        }
        draw();
      }),
    [clock],
  );
  const earlier = useCallback(
    () =>
      past.current
        .filter((s) => !same(s, latest.current))
        .map((s) => [flightOf(s), endOf(s)] as const),
    [],
  );
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return (
    <LauncherFigure
      flight={flightOf(state)}
      noAir={freeOf(state)}
      angle={state.angle}
      angles={[ANGLE.min, ANGLE.max]}
      height={state.height / 100}
      tray={state.tray ? state.tray / 100 : null}
      target={targetOf(state)}
      met={metOf(state)?.t ?? null}
      earlier={earlier}
      forces={(now) => sharesOf(state, now)}
      says={(now) => [
        t("pl.says.time", { t: m2(now.t) }),
        t("pl.says.along", { m: m2(now.x) }),
        t("pl.says.up", { m: m2(now.y) }),
      ]}
      diameter={BALLS[state.ball].diameter}
      ball={state.ball}
      time={time}
      hear={hear}
      layers={{
        path: Boolean(ctx.layers.path),
        noAir: Boolean(ctx.layers.noAir),
        arrows: Boolean(ctx.layers.arrows),
        forces: Boolean(ctx.layers.forces),
        acceleration: Boolean(ctx.layers.acceleration),
        numbers: Boolean(ctx.layers.numbers),
        earlier: Boolean(ctx.layers.earlier),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("pl.figure.label")}
      valueText={t("pl.figure.value", { angle: state.angle })}
      onAngle={(angle) => set({ ...latest.current, angle: snap(angle, ANGLE) })}
      onLaunch={() => ctx.act("release")}
    />
  );
}

/** How many launches stay drawn behind the newest. */
const EARLIER = 4;
const m2 = (v: number) => v.toFixed(2);
const only = (a: LaunchState, b: LaunchState) =>
  a.speed === b.speed &&
  a.height === b.height &&
  a.ball === b.ball &&
  a.air === b.air &&
  a.place === b.place;
const same = (a: LaunchState, b: LaunchState) =>
  only(a, b) && a.angle === b.angle && a.target === b.target && a.tray === b.tray;
/** An earlier angle, at least ten degrees away, that landed in the same place. */
const partner = (s: LaunchState, before: readonly LaunchState[]) =>
  before.findLast(
    (b) =>
      only(s, b) &&
      Math.abs(b.angle - s.angle) >= 10 &&
      Math.abs(readingsOf(b).range / readingsOf(s).range - 1) < 0.02,
  );
/** An earlier level launch, at another speed. */
const level = (s: LaunchState, before: readonly LaunchState[]) =>
  s.angle === 0
    ? before.findLast(
        (b) =>
          b.angle === 0 &&
          b.height === s.height &&
          b.place === s.place &&
          Math.abs(b.speed - s.speed) >= 0.95,
      )
    : undefined;

export const PROJECTILE_LAUNCHER: Simulation<LaunchState> = {
  id: "projectile-launcher",
  name: t("pl.name"),
  subtitle: t("pl.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("pl.question"),
  lead: t("pl.lead"),
  initial: INITIAL,
  // The flight is over in under a second: it opens slowed so it can be followed.
  rate: 0.25,
  run: {
    release: t("pl.launch"),
    hold: t("pl.load"),
    said: t("pl.said.launch"),
    ends: {
      at: endOf,
      said: (s) => {
        const met = metOf(s);
        if (met) return t("pl.said.met", { t: m2(met.t), cm: (met.y * 100).toFixed(0) });
        const landed = { m: m2(readingsOf(s).range), t: m2(readingsOf(s).time) };
        return t(s.target === "none" ? "pl.said.land" : "pl.said.missed", landed);
      },
    },
    step: 0.02,
    span: (s) => SPANS[s.place],
    stopwatch: true,
    tracks: [
      {
        id: "height",
        name: t("pl.track.height"),
        title: t("pl.track.height.title"),
        yLabel: t("pl.track.height.y"),
        lines: [{ name: t("pl.track.height"), at: (s, time) => during(s, time)?.y ?? Number.NaN }],
        range: () => [0, 1.8],
        label: (s) =>
          t("pl.track.height.label", { top: m2(readingsOf(s).top), t: m2(readingsOf(s).time) }),
      },
      {
        id: "distance",
        name: t("pl.track.distance"),
        title: t("pl.track.distance.title"),
        yLabel: t("pl.track.distance.y"),
        lines: [
          { name: t("pl.track.distance"), at: (s, time) => during(s, time)?.x ?? Number.NaN },
        ],
        range: () => [0, 3.2],
        label: (s) => t("pl.track.distance.label", { m: m2(readingsOf(s).range) }),
      },
      {
        id: "speeds",
        name: t("pl.track.speeds"),
        title: t("pl.track.speeds.title"),
        yLabel: t("pl.track.speeds.y"),
        lines: [
          { name: t("pl.track.along"), at: (s, time) => during(s, time)?.vx ?? Number.NaN },
          { name: t("pl.track.up"), at: (s, time) => during(s, time)?.vy ?? Number.NaN },
        ],
        range: () => [-6, 6],
        label: (s) =>
          t("pl.track.speeds.label", {
            along: m2(readingsOf(s).along),
            up: m2(readingsOf(s).up),
          }),
      },
    ],
  },
  controls: [
    {
      kind: "number",
      id: "angle",
      label: t("pl.angle"),
      unit: t("pl.unit.deg"),
      unitName: t("pl.unit.degName"),
      spec: ANGLE,
      get: (s) => s.angle,
      set: (s, angle) => ({ ...s, angle: snap(angle, ANGLE) }),
    },
    {
      kind: "number",
      id: "speed",
      label: t("pl.speed"),
      unit: t("pl.unit.ms"),
      unitName: t("pl.unit.msName"),
      spec: SPEED,
      note: (s) => {
        const most = fastestOf(s);
        return t(most < SPEED.max ? "pl.speed.most" : "pl.speed.note", { u: most.toFixed(1) });
      },
      get: (s) => s.speed,
      set: (s, speed) => fitted({ ...s, speed: snap(speed, SPEED) }),
    },
    {
      kind: "choice",
      id: "ball",
      label: t("pl.ball"),
      options: BALL_IDS.map((id) => ({
        value: id,
        label: t(`pl.ball.${id}` as MessageKey),
      })),
      note: (s) =>
        t("pl.ball.note", {
          g: (BALLS[s.ball].mass * 1000).toFixed(1),
          mm: (BALLS[s.ball].diameter * 1000).toFixed(0),
        }),
      get: (s) => s.ball,
      set: (s, ball) => ({ ...s, ball: BALL_IDS.find((b) => b === ball) ?? s.ball }),
    },
    {
      kind: "choice",
      id: "air",
      label: t("pl.air"),
      options: [
        { value: "yes", label: t("pl.air.yes") },
        { value: "no", label: t("pl.air.no") },
      ],
      get: (s) => (s.air ? "yes" : "no"),
      set: (s, air) => ({ ...s, air: air === "yes" }),
    },
    {
      kind: "number",
      id: "height",
      label: t("pl.height"),
      unit: t("pl.unit.cm"),
      unitName: t("pl.unit.cmName"),
      spec: HEIGHT,
      get: (s) => s.height,
      set: (s, height) => fitted({ ...s, height: snap(height, HEIGHT) }),
    },
    {
      kind: "choice",
      id: "target",
      label: t("pl.target"),
      options: TARGETS.map((id) => ({ value: id, label: t(`pl.target.${id}` as MessageKey) })),
      note: (s) => t(`pl.target.${s.target}.note` as MessageKey),
      get: (s) => s.target,
      set: (s, target) => ({ ...s, target: TARGETS.find((x) => x === target) ?? s.target }),
    },
    {
      kind: "choice",
      id: "place",
      label: t("pl.place"),
      options: PLACES.map((id) => ({ value: id, label: t(`pl.place.${id}` as MessageKey) })),
      note: (s) =>
        t(s.air && s.place !== "earth" ? "pl.place.air" : "pl.place.note", {
          g: gOf(s).toFixed(2),
        }),
      get: (s) => s.place,
      set: (s, place) => fitted({ ...s, place: PLACES.find((x) => x === place) ?? s.place }),
    },
  ],
  actions: [],
  layers: [
    { id: "path", label: t("pl.layer.path"), on: true },
    { id: "arrows", label: t("pl.layer.arrows"), on: true },
    { id: "earlier", label: t("pl.layer.earlier"), on: true },
    { id: "forces", label: t("pl.layer.forces"), on: false },
    { id: "acceleration", label: t("pl.layer.acceleration"), on: false },
    { id: "numbers", label: t("pl.layer.numbers"), on: false },
    { id: "noAir", label: t("pl.layer.noAir"), on: false },
    { id: "labels", label: t("pl.layer.labels"), on: false },
  ],
  legend: [
    { group: "launcher", letter: "A", label: t("pl.part.launcher") },
    { group: "stand", letter: "B", label: t("pl.part.stand") },
    { group: "track", letter: "C", label: t("pl.part.track") },
    { group: "hanger", letter: "D", label: t("pl.part.hanger") },
  ],
  watch: (s) => {
    const met = metOf(s);
    return met
      ? { value: m2(met.t), unit: t("pl.watch.met") }
      : { value: m2(readingsOf(s).range), unit: t("pl.watch") };
  },
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "range", label: t("pl.read.range"), value: `${r.range.toFixed(3)} m` },
      { id: "time", label: t("pl.read.time"), value: `${r.time.toFixed(3)} s` },
      { id: "top", label: t("pl.read.top"), value: `${r.top.toFixed(3)} m` },
      { id: "along", label: t("pl.read.along"), value: `${m2(r.along)} m/s` },
      { id: "up", label: t("pl.read.up"), value: `${m2(r.up)} m/s` },
      { id: "landing", label: t("pl.read.landing"), value: `${m2(r.landing)} m/s` },
      { id: "short", label: t("pl.read.short"), value: `${r.short.toFixed(1)} cm` },
    ];
  },
  graphs: [
    {
      id: "range",
      name: t("pl.graph.name"),
      title: t("pl.graph.title"),
      xLabel: t("pl.graph.x"),
      yLabel: t("pl.graph.y"),
      xMax: ANGLE.max,
      yMax: 3.2,
      line: rangeCurve,
      point: (s) => [s.angle, readingsOf(s).range],
      curve: (s) => `${s.speed} ${s.height} ${s.place} ${s.air ? s.ball : "free"}`,
      caption: () => t("pl.graph.caption"),
      label: (s) => t("pl.graph.label", { x: s.angle, y: m2(readingsOf(s).range) }),
    },
  ],
  cases: LAUNCH_CASES,
  happens: happensOf,
  puzzles: LAUNCH_PUZZLES,
  walk: LAUNCH_WALK,
  prompts: [
    {
      id: "far",
      text: t("pl.try.far"),
      found: (s) => readingsOf(s).range > furthestOf(s)[1] * 0.999,
      why: (s) => t("pl.try.far.why", { angle: s.angle, m: m2(readingsOf(s).range) }),
    },
    {
      id: "pair",
      text: t("pl.try.pair"),
      found: (s, before) => partner(s, before) !== undefined,
      why: (s, before) => {
        const was = partner(s, before) ?? s;
        return t("pl.try.pair.why", {
          a: Math.min(was.angle, s.angle),
          b: Math.max(was.angle, s.angle),
          m: m2(readingsOf(s).range),
        });
      },
    },
    {
      id: "level",
      text: t("pl.try.level"),
      found: (s, before) => level(s, before) !== undefined,
      why: (s, before) =>
        t("pl.try.level.why", {
          a: m2(readingsOf(level(s, before) ?? s).time),
          b: m2(readingsOf(s).time),
        }),
    },
    {
      id: "light",
      text: t("pl.try.light"),
      found: (s) => s.ball === "light" && s.air && readingsOf(s).short >= 5,
      why: (s) =>
        t("pl.try.light.why", {
          light: readingsOf(s).short.toFixed(0),
          steel: readingsOf({ ...s, ball: "steel" }).short.toFixed(1),
        }),
    },
    {
      id: "drop",
      text: t("pl.try.drop"),
      found: (s) => s.target === "drop" && metOf(s) !== null,
      why: (s) => t("pl.try.drop.why", { angle: s.angle, t: m2(endOf(s)) }),
    },
  ],
  why: t("pl.why"),
  timeNote: "",
  hint: t("pl.figure.hint"),
  readout: (s) =>
    metOf(s)
      ? t("pl.readout.met", { angle: s.angle, t: m2(endOf(s)) })
      : t("pl.readout", { angle: s.angle, m: m2(readingsOf(s).range) }),
  encode: (s) => ({
    a: String(s.angle),
    v: s.speed.toFixed(1),
    h: String(s.height),
    ball: s.ball,
    air: s.air ? "1" : "0",
    at: s.place,
    to: s.target,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const [a, v, h] = ["a", "v", "h"].map(num);
    return fitted({
      angle: a === undefined ? initial.angle : snap(a, ANGLE),
      speed: v === undefined ? initial.speed : snap(v, SPEED),
      height: h === undefined ? initial.height : snap(h, HEIGHT),
      ball: BALL_IDS.find((b) => b === p.get("ball")) ?? initial.ball,
      air: p.get("air") !== "0",
      place: PLACES.find((x) => x === p.get("at")) ?? initial.place,
      target: TARGETS.find((x) => x === p.get("to")) ?? initial.target,
      tray: 0,
    });
  },
  same,
  figure: (ctx) => <Figure ctx={ctx} />,
};

/** The ball while it is in the air: nothing once it has landed, or hit the target. */
function during(s: LaunchState, time: number) {
  const flight = flightOf(s);
  return time <= endOf(s) + 1e-9 ? flight.at(time) : undefined;
}

export function ProjectileLauncher() {
  return <SimulationScreen sim={PROJECTILE_LAUNCHER} />;
}
