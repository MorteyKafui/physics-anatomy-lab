"use client";

import { OrbitFigure } from "@pa/apparatus/planets-and-orbits";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  DISTANCE,
  EDGE,
  INITIAL,
  keplerLine,
  METRES,
  momentOf,
  readingsOf,
  roof,
  SECONDS,
  spanOf,
  SPEED,
  STAR,
  trackOf,
  viewOf,
  type OrbitState,
} from "./model";
import { ORBIT_WALK } from "./walk";

const WORDS = { unit: t("or.unit.au"), scale: t("or.figure.scale") };

function Figure({ ctx }: { ctx: FigureContext<OrbitState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  const { orbit, reach, leaves } = viewOf(state);
  return (
    <OrbitFigure
      orbit={orbit}
      metres={METRES}
      seconds={SECONDS}
      star={state.star}
      reach={reach}
      leaves={leaves}
      time={time}
      hear={hear}
      layers={{
        path: Boolean(ctx.layers.path),
        areas: Boolean(ctx.layers.areas),
        arrows: Boolean(ctx.layers.arrows),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      words={WORDS}
      label={t("or.figure.label")}
      valueText={t("or.figure.value", { v: state.speed.toFixed(1) })}
      speed={state.speed}
      speeds={[SPEED.min, SPEED.max]}
      onSpeed={(v) => set({ ...latest.current, speed: snap(v, SPEED) })}
      onRelease={() => ctx.act("release")}
    />
  );
}

const n2 = (v: number) => v.toFixed(2);
const years = (s: OrbitState) => readingsOf(s).year;
const round = (s: OrbitState) => readingsOf(s).eccentricity < 0.02;
/** An earlier circle round the same star, at most half as far out. */
const inner = (s: OrbitState, before: readonly OrbitState[]) =>
  round(s)
    ? before.findLast((b) => round(b) && b.star === s.star && s.distance >= 1.95 * b.distance)
    : undefined;
/** An earlier circle at the same distance round a star at most half as heavy. */
const lighter = (s: OrbitState, before: readonly OrbitState[]) =>
  round(s)
    ? before.findLast((b) => round(b) && b.distance === s.distance && s.star >= 1.95 * b.star)
    : undefined;
const kind = (s: OrbitState) => {
  const { eccentricity: e, year } = readingsOf(s);
  return t(year === undefined ? "or.read.away" : e < 0.02 ? "or.read.circle" : "or.read.ellipse");
};
/** The least and the most energy it has on the drawing, MJ/kg: at one end of its path or the other. */
const energies = (s: OrbitState) => {
  const { orbit, leaves } = viewOf(s);
  const half = orbit.period ? orbit.period / SECONDS / 2 : Infinity;
  const [a, b] = [momentOf(s, 0), momentOf(s, Math.min(half, leaves))];
  return { low: Math.min(a.stored, b.stored), high: Math.max(a.moving, b.moving) };
};
const fastest = (s: OrbitState) => {
  const { orbit, leaves } = viewOf(s);
  const half = orbit.period ? orbit.period / SECONDS / 2 : Infinity;
  return Math.max(s.speed, momentOf(s, Math.min(half, leaves)).speed);
};

export const PLANETS_AND_ORBITS: Simulation<OrbitState> = {
  id: "planets-and-orbits",
  name: t("or.name"),
  subtitle: t("or.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("or.question"),
  lead: t("or.lead"),
  initial: INITIAL,
  rate: 0.25,
  run: {
    release: t("or.release"),
    hold: t("or.hold"),
    said: t("or.said.release"),
    ends: {
      at: (s) => viewOf(s).leaves,
      said: (s) => {
        const year = years(s);
        return year === undefined
          ? t("or.said.gone")
          : t("or.said.far", { au: EDGE, years: year.toFixed(year < 100 ? 1 : 0) });
      },
    },
    step: 0.02,
    span: spanOf,
    time: {
      unit: t("or.unit.years"),
      axis: t("or.time.axis"),
      rates: [
        { rate: 1, label: t("or.rate.year") },
        { rate: 0.25, label: t("or.rate.season") },
        { rate: 1 / 12, label: t("or.rate.month") },
      ],
    },
    stopwatch: true,
    tracks: [
      {
        id: "distance",
        name: t("or.track.distance"),
        title: t("or.track.distance.title"),
        yLabel: t("or.track.distance.y"),
        lines: [{ name: t("or.track.distance"), at: (s, time) => trackOf(s, "distance")(time) }],
        range: (s) => [0, roof(Math.min(EDGE, readingsOf(s).furthest) * 1.05)],
        label: (s) =>
          t("or.track.distance.label", {
            near: n2(readingsOf(s).nearest),
            far: readingsOf(s).year === undefined ? "∞" : n2(readingsOf(s).furthest),
          }),
      },
      {
        id: "speed",
        name: t("or.track.speed"),
        title: t("or.track.speed.title"),
        yLabel: t("or.track.speed.y"),
        lines: [{ name: t("or.track.speed"), at: (s, time) => trackOf(s, "speed")(time) }],
        range: (s) => [0, roof(fastest(s) * 1.05)],
        label: (s) => t("or.track.speed.label", { v: fastest(s).toFixed(1) }),
      },
      {
        id: "energy",
        bars: true,
        name: t("or.track.energy"),
        title: t("or.track.energy.title"),
        yLabel: t("or.track.energy.y"),
        lines: [
          { name: t("or.track.moving"), at: (s, time) => trackOf(s, "moving")(time) },
          { name: t("or.track.stored"), at: (s, time) => trackOf(s, "stored")(time) },
          { name: t("or.track.total"), at: (s, time) => trackOf(s, "total")(time) },
        ],
        range: (s) => {
          const { low, high } = energies(s);
          return [-roof(-low * 1.05), roof(high * 1.05)];
        },
        label: (s) => t("or.track.energy.label", { e: momentOf(s, 0).total.toFixed(0) }),
      },
    ],
  },
  controls: [
    {
      kind: "number",
      id: "speed",
      label: t("or.speed"),
      unit: t("or.unit.kms"),
      unitName: t("or.unit.kmsName"),
      spec: SPEED,
      get: (s) => s.speed,
      set: (s, speed) => ({ ...s, speed: snap(speed, SPEED) }),
    },
    {
      kind: "number",
      id: "distance",
      label: t("or.distance"),
      unit: t("or.unit.au"),
      unitName: t("or.unit.auName"),
      spec: DISTANCE,
      note: () => t("or.distance.note"),
      get: (s) => s.distance,
      set: (s, distance) => ({ ...s, distance: snap(distance, DISTANCE) }),
    },
    {
      kind: "number",
      id: "star",
      label: t("or.star"),
      unit: t("or.unit.suns"),
      unitName: t("or.unit.suns"),
      spec: STAR,
      get: (s) => s.star,
      set: (s, star) => ({ ...s, star: snap(star, STAR) }),
    },
  ],
  actions: [],
  layers: [
    { id: "areas", label: t("or.layer.areas"), on: true },
    { id: "arrows", label: t("or.layer.arrows"), on: true },
    { id: "path", label: t("or.layer.path"), on: false },
    { id: "labels", label: t("or.layer.labels"), on: false },
  ],
  legend: [
    { group: "star", letter: "A", label: t("or.part.star") },
    { group: "planet", letter: "B", label: t("or.part.planet") },
    { group: "path", letter: "C", label: t("or.part.path") },
  ],
  watch: (s) => {
    const year = years(s);
    return year === undefined
      ? { value: "∞", unit: t("or.watch.never") }
      : { value: year < 100 ? n2(year) : year.toFixed(0), unit: t("or.watch") };
  },
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "kind", label: t("or.read.kind"), value: kind(s), status: true },
      {
        id: "year",
        label: t("or.read.year"),
        value:
          r.year === undefined ? t("or.read.never") : `${r.year.toFixed(3)} ${t("or.unit.years")}`,
      },
      {
        id: "half",
        label: t("or.read.half"),
        value: r.halfWidth === undefined ? t("or.read.never") : `${r.halfWidth.toFixed(3)} AU`,
      },
      { id: "nearest", label: t("or.read.nearest"), value: `${r.nearest.toFixed(3)} AU` },
      {
        id: "furthest",
        label: t("or.read.furthest"),
        value: r.year === undefined ? t("or.read.never") : `${r.furthest.toFixed(2)} AU`,
      },
      { id: "e", label: t("or.read.e"), value: r.eccentricity.toFixed(3) },
      { id: "circle", label: t("or.read.circleSpeed"), value: `${r.circle.toFixed(1)} km/s` },
      { id: "escape", label: t("or.read.escape"), value: `${r.escape.toFixed(1)} km/s` },
    ];
  },
  graphs: [
    {
      id: "kepler",
      name: t("or.graph.name"),
      title: t("or.graph.title"),
      xLabel: t("or.graph.x"),
      yLabel: t("or.graph.y"),
      xMax: 12,
      yMax: 12,
      line: keplerLine,
      // One that never comes back has no year, so it has no place on this graph.
      point: (s) => [(readingsOf(s).halfWidth ?? -1) ** 3, (readingsOf(s).year ?? 0) ** 2],
      curve: (s) => String(s.star),
      caption: () => t("or.graph.caption"),
      label: (s) => {
        const { halfWidth, year } = readingsOf(s);
        return halfWidth === undefined || year === undefined
          ? t("or.graph.none")
          : t("or.graph.label", { x: n2(halfWidth ** 3), y: n2(year ** 2) });
      },
    },
  ],
  walk: ORBIT_WALK,
  prompts: [
    {
      id: "circle",
      text: t("or.try.circle"),
      found: round,
      why: (s) => t("or.try.circle.why", { v: s.speed.toFixed(1), years: n2(years(s) ?? 0) }),
    },
    {
      id: "away",
      text: t("or.try.away"),
      found: (s) => years(s) === undefined,
      why: (s) =>
        t("or.try.away.why", {
          v: readingsOf(s).escape.toFixed(1),
          circle: readingsOf(s).circle.toFixed(1),
        }),
    },
    {
      id: "further",
      text: t("or.try.further"),
      found: (s, before) => inner(s, before) !== undefined,
      why: (s, before) => {
        const was = inner(s, before) ?? s;
        return t("or.try.further.why", {
          a: n2(was.distance),
          b: n2(s.distance),
          from: n2(years(was) ?? 0),
          to: n2(years(s) ?? 0),
        });
      },
    },
    {
      id: "heavier",
      text: t("or.try.heavier"),
      found: (s, before) => lighter(s, before) !== undefined,
      why: (s, before) => {
        const was = lighter(s, before) ?? s;
        return t("or.try.heavier.why", {
          v: was.speed.toFixed(1),
          w: s.speed.toFixed(1),
          from: n2(years(was) ?? 0),
          to: n2(years(s) ?? 0),
        });
      },
    },
  ],
  why: t("or.why"),
  timeNote: "",
  hint: t("or.figure.hint"),
  readout: (s) => {
    const year = years(s);
    return year === undefined
      ? t("or.readout.away", { v: s.speed.toFixed(1) })
      : t("or.readout", { v: s.speed.toFixed(1), years: year < 100 ? n2(year) : year.toFixed(0) });
  },
  encode: (s) => ({
    v: s.speed.toFixed(1),
    r: s.distance.toFixed(2),
    m: s.star.toFixed(1),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const [v, r, m] = ["v", "r", "m"].map(num);
    return {
      speed: v === undefined ? initial.speed : snap(v, SPEED),
      distance: r === undefined ? initial.distance : snap(r, DISTANCE),
      star: m === undefined ? initial.star : snap(m, STAR),
    };
  },
  same: (a, b) => a.speed === b.speed && a.distance === b.distance && a.star === b.star,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function PlanetsAndOrbits() {
  return <SimulationScreen sim={PLANETS_AND_ORBITS} />;
}
