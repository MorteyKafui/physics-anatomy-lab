"use client";

import { OrbitFigure } from "@pa/apparatus/planets-and-orbits";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import { useCallback, useEffect, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { Control, FigureContext, Simulation } from "../_screen/types";
import { happensOf, keepsStill, PLANET_CASES, SATELLITE_CASES } from "./cases";
import {
  cubeOf,
  cutOf,
  DAY,
  DISTANCE,
  extremesOf,
  FAST,
  fateOf,
  GROUND,
  INITIAL,
  INITIAL_EARTH,
  isCircle,
  keplerLine,
  momentOf,
  OUT,
  overAt,
  readingsOf,
  roof,
  scaleOf,
  spanOf,
  SPEED,
  STAR,
  startOf,
  trackOf,
  viewOf,
  type OrbitState,
  type Round,
} from "./model";
import { ORBIT_PUZZLES } from "./puzzles";
import { ORBIT_WALK, SATELLITE_WALK } from "./walk";

/** A word of the satellite's own where it has one, else the planet's. */
const word = (round: Round, key: string, values?: Record<string, string | number>) => {
  const own = `or.sat.${key}`;
  return t((round === "earth" && hasMessage(own) ? own : `or.${key}`) as MessageKey, values);
};
const FIGURE_WORDS = {
  star: { unit: t("or.unit.au"), scale: t("or.figure.scale") },
  earth: { unit: t("or.unit.short"), scale: t("or.sat.figure.scale") },
};
const MARK_WORDS = {
  nearest: t("or.mark.nearest"),
  furthest: t("or.mark.furthest"),
  focus: t("or.mark.focus"),
};
const EARTH = { radius: GROUND, day: DAY };

function Figure({ ctx }: { ctx: FigureContext<OrbitState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  const { orbit, reach } = viewOf(state);
  const { metres, seconds } = scaleOf(state);
  const { speed } = startOf(state);
  const earth = state.round === "earth";
  const spec = earth ? FAST : SPEED;
  return (
    <OrbitFigure
      orbit={orbit}
      metres={metres}
      seconds={seconds}
      star={state.star}
      veiled={Boolean(state.veiled)}
      earth={earth ? EARTH : undefined}
      cut={cutOf(state)}
      reach={reach}
      leaves={overAt(state)}
      time={time}
      hear={hear}
      layers={{
        path: Boolean(ctx.layers.path),
        areas: Boolean(ctx.layers.areas),
        arrows: Boolean(ctx.layers.arrows),
        labels: Boolean(ctx.layers.labels),
        marks: Boolean(ctx.layers.marks),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      words={{ ...FIGURE_WORDS[state.round], ...MARK_WORDS }}
      label={word(state.round, "figure.label")}
      valueText={t("or.figure.value", { v: speed.toFixed(spec.decimals) })}
      speed={speed}
      speeds={[spec.min, spec.max]}
      steps={[spec.fine, spec.coarse]}
      onSpeed={(v) =>
        set({ ...latest.current, [earth ? "fast" : "speed"]: snap(v, earth ? FAST : SPEED) })
      }
      onRelease={() => ctx.act("release")}
    />
  );
}

const n2 = (v: number) => v.toFixed(2);
const turnOf = (s: OrbitState) => readingsOf(s).turn;
/** An earlier circle round the same star, at most half as far out. */
const inner = (s: OrbitState, before: readonly OrbitState[]) =>
  isCircle(s)
    ? before.findLast(
        (b) =>
          b.round === "star" && isCircle(b) && b.star === s.star && s.distance >= 1.95 * b.distance,
      )
    : undefined;
/** An earlier circle at the same distance round a star at most half as heavy. */
const lighter = (s: OrbitState, before: readonly OrbitState[]) =>
  isCircle(s)
    ? before.findLast(
        (b) =>
          b.round === "star" && isCircle(b) && b.distance === s.distance && s.star >= 1.95 * b.star,
      )
    : undefined;
const round: Control<OrbitState> = {
  kind: "choice",
  id: "round",
  label: t("or.round"),
  options: [
    { value: "star", label: t("or.round.star") },
    { value: "earth", label: t("or.round.earth") },
  ],
  long: true,
  get: (s) => s.round,
  set: (s, value) => ({ ...s, round: value as Round, cut: undefined }),
};
const PLANET_CONTROLS: readonly Control<OrbitState>[] = [
  round,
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
];
const SATELLITE_CONTROLS: readonly Control<OrbitState>[] = [
  round,
  {
    kind: "number",
    id: "fast",
    label: t("or.speed"),
    unit: t("or.unit.kms"),
    unitName: t("or.unit.kmsName"),
    spec: FAST,
    get: (s) => s.fast,
    set: (s, fast) => ({ ...s, fast: snap(fast, FAST) }),
  },
  {
    kind: "number",
    id: "out",
    label: t("or.sat.distance"),
    unit: t("or.unit.short"),
    unitName: t("or.unit.thousand"),
    spec: OUT,
    note: (s) =>
      t("or.sat.distance.note", {
        km: (Math.round((s.out - GROUND) * 100) * 10).toLocaleString("en-GB"),
      }),
    get: (s) => s.out,
    set: (s, out) => ({ ...s, out: snap(out, OUT) }),
  },
];

const PLANET_PROMPTS: Simulation<OrbitState>["prompts"] = [
  {
    id: "circle",
    text: t("or.try.circle"),
    found: isCircle,
    why: (s) => t("or.try.circle.why", { v: s.speed.toFixed(1), years: n2(turnOf(s) ?? 0) }),
  },
  {
    id: "gravity",
    text: t("or.try.gravity"),
    found: (s) => s.cut !== undefined && fateOf(s) === "straight",
    why: (s) => t("or.try.gravity.why", { v: momentOf(s, s.cut!).speed.toFixed(1) }),
  },
  {
    id: "away",
    text: t("or.try.away"),
    found: (s) => fateOf(s) === "away",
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
        from: n2(turnOf(was) ?? 0),
        to: n2(turnOf(s) ?? 0),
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
        from: n2(turnOf(was) ?? 0),
        to: n2(turnOf(s) ?? 0),
      });
    },
  },
];
const SATELLITE_PROMPTS: Simulation<OrbitState>["prompts"] = [
  {
    id: "level",
    text: t("or.sat.try.level"),
    found: isCircle,
    why: (s) => t("or.sat.try.level.why", { v: s.fast.toFixed(2), hours: n2(turnOf(s) ?? 0) }),
  },
  {
    id: "lands",
    text: t("or.sat.try.lands"),
    found: (s) => fateOf(s) === "in",
    why: (s) =>
      t("or.sat.try.lands.why", {
        v: s.fast.toFixed(2),
        circle: n2(readingsOf(s).circle),
        hours: n2(overAt(s)),
      }),
  },
  {
    id: "still",
    text: t("or.sat.try.still"),
    found: keepsStill,
    why: (s) =>
      t("or.sat.try.still.why", {
        r: s.out.toFixed(1),
        v: s.fast.toFixed(2),
        hours: n2(turnOf(s) ?? 0),
      }),
  },
];

const RATES: Readonly<Record<Round, readonly { rate: number; label: string }[]>> = {
  star: [
    { rate: 1, label: t("or.rate.year") },
    { rate: 0.25, label: t("or.rate.season") },
    { rate: 1 / 12, label: t("or.rate.month") },
  ],
  earth: [
    { rate: 4, label: t("or.rate.hours") },
    { rate: 1, label: t("or.rate.hour") },
    { rate: 1 / 6, label: t("or.rate.minutes") },
  ],
};
/** On Kepler's graph: AU³ and years², or (10 000 km)³ and hours². */
const KEPLER = { star: { xMax: 12, yMax: 12 }, earth: { xMax: 125, yMax: 1000 } };

/** The screen for each: the same apparatus, in its own units, with its own things to find. */
function screenOf(form: Round): Simulation<OrbitState> {
  const w = (key: string, values?: Record<string, string | number>) => word(form, key, values);
  const earth = form === "earth";
  const unit = t(earth ? "or.unit.short" : "or.unit.au");
  const time = t(earth ? "or.unit.hours" : "or.unit.years");
  const far = (v: number, places = 3) => `${v.toFixed(earth ? 1 : places)} ${unit}`;
  const fast = (v: number) => v.toFixed(earth ? 2 : 1);
  const long = (v: number) => (v < 100 ? n2(v) : v.toFixed(0));
  const kind = (s: OrbitState) => {
    const fate = fateOf(s);
    if (fate === "round")
      return keepsStill(s)
        ? t("or.read.still")
        : t(isCircle(s) ? "or.read.circle" : "or.read.ellipse");
    return w(`read.${fate}`);
  };
  return {
    id: "planets-and-orbits",
    name: t("or.name"),
    subtitle: w("on"),
    colour: "var(--pa-topic-mechanics)",
    question: w("question"),
    lead: w("lead"),
    initial: earth ? INITIAL_EARTH : INITIAL,
    rate: earth ? 1 : 0.25,
    run: {
      release: t("or.release"),
      hold: t("or.hold"),
      said: w("said.release"),
      again: (s) => (s.cut === undefined ? s : { ...s, cut: undefined }),
      ends: {
        at: overAt,
        said: (s) => {
          const fate = fateOf(s);
          if (fate === "in") return w("said.in", { v: fast(momentOf(s, overAt(s)).speed) });
          if (fate === "straight") return t("or.said.straight");
          const { period } = viewOf(s).orbit;
          const back = period && period / scaleOf(s).seconds;
          return back === undefined
            ? w("said.gone")
            : w("said.far", {
                edge: scaleOf(s).edge,
                time: back.toFixed(back < 100 ? 1 : 0),
              });
        },
      },
      step: earth ? 0.1 : 0.02,
      span: spanOf,
      time: { unit: time, axis: w("time.axis"), rates: RATES[form] },
      stopwatch: true,
      tracks: [
        {
          id: "distance",
          name: t("or.track.distance"),
          title: w("track.distance.title"),
          yLabel: w("track.distance.y"),
          lines: [{ name: t("or.track.distance"), at: (s, at) => trackOf(s, "distance")(at) }],
          range: (s) => [0, roof(extremesOf(s).distance * 1.05)],
          label: (s) => {
            const r = readingsOf(s);
            if (r.turn === undefined) return w("track.distance.once");
            return t("or.track.distance.label", {
              near: far(r.nearest, 2),
              far: far(r.furthest, 2),
            });
          },
        },
        {
          id: "speed",
          name: t("or.track.speed"),
          title: t("or.track.speed.title"),
          yLabel: t("or.track.speed.y"),
          lines: [{ name: t("or.track.speed"), at: (s, at) => trackOf(s, "speed")(at) }],
          range: (s) => [0, roof(extremesOf(s).speed * 1.05)],
          label: (s) => t("or.track.speed.label", { v: fast(extremesOf(s).speed) }),
        },
        {
          id: "energy",
          bars: true,
          name: t("or.track.energy"),
          title: t("or.track.energy.title"),
          yLabel: t("or.track.energy.y"),
          lines: [
            { name: t("or.track.moving"), at: (s, at) => trackOf(s, "moving")(at) },
            { name: t("or.track.stored"), at: (s, at) => trackOf(s, "stored")(at) },
            { name: t("or.track.total"), at: (s, at) => trackOf(s, "total")(at) },
          ],
          range: (s) => {
            const { stored, moving } = extremesOf(s);
            return [-roof(-stored * 1.05), roof(moving * 1.05)];
          },
          label: (s) =>
            t("or.track.energy.label", { e: momentOf(s, 0).total.toFixed(earth ? 1 : 0) }),
        },
      ],
    },
    controls: earth ? SATELLITE_CONTROLS : PLANET_CONTROLS,
    cases: earth ? SATELLITE_CASES : PLANET_CASES,
    happens: happensOf,
    puzzles: ORBIT_PUZZLES,
    actions: [
      {
        id: "gravity",
        label: t("or.gravity"),
        during: {
          set: (s, cut) => ({ ...s, cut }),
          done: (s) => s.cut !== undefined,
          after: t("or.gravity.off"),
          said: t("or.said.off"),
        },
      },
    ],
    layers: [
      { id: "areas", label: t("or.layer.areas"), on: true },
      { id: "arrows", label: w("layer.arrows"), on: true },
      { id: "path", label: t("or.layer.path"), on: false },
      { id: "marks", label: t("or.layer.marks"), on: false },
      { id: "labels", label: t("or.layer.labels"), on: false },
    ],
    legend: [
      { group: "star", letter: "A", label: w("part.star") },
      { group: "planet", letter: "B", label: w("part.planet") },
      { group: "path", letter: "C", label: t("or.part.path") },
    ],
    watch: (s) => {
      const fate = fateOf(s);
      if (fate === "round") return { value: long(turnOf(s)!), unit: w("watch") };
      if (fate === "in") return { value: long(overAt(s)), unit: w("watch.in") };
      if (fate === "straight")
        return { value: fast(momentOf(s, s.cut!).speed), unit: t("or.watch.straight") };
      return { value: "∞", unit: t("or.watch.never") };
    },
    readings: (s) => {
      const r = readingsOf(s);
      const fate = fateOf(s);
      const speeds = [
        { id: "circle", label: t("or.read.circleSpeed"), value: `${fast(r.circle)} km/s` },
        { id: "escape", label: t("or.read.escape"), value: `${fast(r.escape)} km/s` },
      ];
      const path = { id: "kind", label: t("or.read.kind"), value: kind(s), status: true };
      if (fate === "straight") return [path, ...speeds];
      const never = w(fate === "in" ? "read.in" : "read.never");
      return [
        path,
        {
          id: "year",
          label: t("or.read.year"),
          value: r.turn === undefined ? never : `${r.turn.toFixed(3)} ${time}`,
        },
        {
          id: "half",
          label: t("or.read.half"),
          value: r.halfWidth === undefined ? never : far(r.halfWidth),
        },
        ...(fate === "in"
          ? []
          : [{ id: "nearest", label: w("read.nearest"), value: far(r.nearest) }]),
        {
          id: "furthest",
          label: w("read.furthest"),
          value: Number.isFinite(r.furthest) ? far(r.furthest, 2) : never,
        },
        { id: "e", label: t("or.read.e"), value: r.eccentricity.toFixed(3) },
        ...speeds,
      ];
    },
    graphs: [
      {
        id: "kepler",
        name: t("or.graph.name"),
        title: w("graph.title"),
        xLabel: w("graph.x"),
        yLabel: w("graph.y"),
        ...KEPLER[form],
        line: (s) => keplerLine(s, KEPLER[form].xMax),
        // One that does not go round has no time once round, so it has no place on this graph.
        point: (s) => {
          const { halfWidth, turn } = readingsOf(s);
          return halfWidth === undefined || turn === undefined
            ? [-1, 0]
            : [cubeOf(s, halfWidth), turn ** 2];
        },
        curve: (s) => (earth ? "earth" : String(s.star)),
        caption: () => w("graph.caption"),
        label: (s) => {
          const { halfWidth, turn } = readingsOf(s);
          return halfWidth === undefined || turn === undefined
            ? w("graph.none")
            : w("graph.label", { x: n2(cubeOf(s, halfWidth)), y: n2(turn ** 2) });
        },
      },
    ],
    walk: earth ? SATELLITE_WALK : ORBIT_WALK,
    prompts: earth ? SATELLITE_PROMPTS : PLANET_PROMPTS,
    why: w("why"),
    timeNote: "",
    hint: w("figure.hint"),
    readout: (s) => {
      const v = fast(startOf(s).speed);
      const fate = fateOf(s);
      if (fate === "round") return w("readout", { v, time: long(turnOf(s)!) });
      return w(`readout.${fate}`, { v });
    },
    encode: (s): Record<string, string> =>
      s.round === "earth"
        ? { c: "earth", u: s.out.toFixed(1), f: s.fast.toFixed(2) }
        : { v: s.speed.toFixed(1), r: s.distance.toFixed(2), m: s.star.toFixed(1) },
    decode: (query, initial) => {
      const p = new URLSearchParams(query);
      const num = (key: string, spec: NumberSpec, otherwise: number) => {
        const raw = p.get(key);
        const v = raw === null ? Number.NaN : Number(raw);
        return Number.isFinite(v) ? snap(v, spec) : otherwise;
      };
      const c = p.get("c");
      return {
        round: c === "earth" || c === "star" ? c : initial.round,
        speed: num("v", SPEED, initial.speed),
        distance: num("r", DISTANCE, initial.distance),
        star: num("m", STAR, initial.star),
        out: num("u", OUT, initial.out),
        fast: num("f", FAST, initial.fast),
      };
    },
    // Not `cut`: turning gravity off is part of the run, and takes hold of nothing.
    same: (a, b) =>
      a.round === b.round &&
      a.speed === b.speed &&
      a.distance === b.distance &&
      a.star === b.star &&
      a.out === b.out &&
      a.fast === b.fast,
    figure: (ctx) => <Figure ctx={ctx} />,
  };
}

const FORMS = { star: screenOf("star"), earth: screenOf("earth") };
export const PLANETS_AND_ORBITS: Simulation<OrbitState> = {
  ...FORMS.star,
  forms: { all: [FORMS.star, FORMS.earth], of: (s) => FORMS[s.round] },
};

export function PlanetsAndOrbits() {
  return <SimulationScreen sim={PLANETS_AND_ORBITS} />;
}
