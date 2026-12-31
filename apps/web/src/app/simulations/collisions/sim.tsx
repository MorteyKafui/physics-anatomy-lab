"use client";

import { CollisionFigure, type Bumper } from "@pa/apparatus/collisions";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { COLLISION_CASES, happensOf } from "./cases";
import {
  axisFor,
  centreAt,
  endOf,
  GIVES_BACK,
  INITIAL,
  LEFT_SPEED,
  letGo,
  MASS,
  massesOf,
  momentOf,
  mostOf,
  partingOf,
  pushOf,
  readingsOf,
  RIGHT_SPEED,
  roof,
  runOf,
  spanOf,
  swapOf,
  together,
  type CollisionState,
} from "./model";
import { COLLISION_PUZZLES } from "./puzzles";
import { COLLISION_WALK } from "./walk";

const n2 = (v: number) => tidy(v.toFixed(2));
const n3 = (v: number) => tidy(v.toFixed(3));
/** No "-0.00", and a real minus sign. */
function tidy(text: string) {
  return Number(text) === 0 ? text.replace("-", "") : text.replace("-", "−");
}
/** "0.40 m/s to the right". */
const going = (v: number) =>
  Math.abs(v) < 0.005
    ? t("co.still")
    : t(v > 0 ? "co.right" : "co.left", { v: Math.abs(v).toFixed(2) });

/** Given a speed, they are not tied together any more. */
const pushed = (s: CollisionState, speed: Partial<CollisionState>): CollisionState => ({
  ...s,
  ...speed,
  bumper: s.bumper === "thread" ? "spring" : s.bumper,
});
/** The most time across the graph of the push, ms. */
const TOUCH_MS = 60;

function Figure({ ctx }: { ctx: FigureContext<CollisionState> }) {
  const { state, set, clock } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return (
    <CollisionFigure
      run={runOf(state)}
      speeds={letGo(state)}
      masses={massesOf(state)}
      slabs={[(state.left - MASS.min) / MASS.step, (state.right - MASS.min) / MASS.step]}
      bumper={state.bumper}
      boxed={Boolean(state.boxed)}
      time={time}
      hear={hear}
      layers={{
        marks: Boolean(ctx.layers.marks),
        speeds: Boolean(ctx.layers.speeds),
        momenta: Boolean(ctx.layers.momenta),
        centre: Boolean(ctx.layers.centre),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("co.figure.label")}
      names={[t("co.figure.leftName"), t("co.figure.rightName")]}
      words={[going(letGo(state)[0]), going(letGo(state)[1])]}
      limits={[
        [LEFT_SPEED.min, LEFT_SPEED.max],
        [RIGHT_SPEED.min, RIGHT_SPEED.max],
      ]}
      onSpeed={(glider, speed) => {
        const now = latest.current;
        const next = glider
          ? pushed(now, { rightSpeed: snap(speed, RIGHT_SPEED) })
          : pushed(now, { leftSpeed: snap(speed, LEFT_SPEED) });
        if (!COLLISIONS.same(next, now)) set(next);
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

const meets = (s: CollisionState) => runOf(s).meets !== undefined;
const percent = (share: number) => String(Math.round(share * 100));
type Pick = (at: ReturnType<typeof together>) => number;
/** A quantity of the two at a time, for a graph. */
const during = (pick: Pick) => (s: CollisionState, time: number) => {
  const now = momentOf(s, time);
  return now ? pick(together(s, now.v)) : NaN;
};

export const COLLISIONS: Simulation<CollisionState> = {
  id: "collisions",
  name: t("co.name"),
  subtitle: t("co.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("co.question"),
  lead: t("co.lead"),
  initial: INITIAL,
  rate: 1,
  run: {
    release: t("co.release"),
    hold: t("co.hold"),
    said: t("co.said.release"),
    ends: {
      at: endOf,
      said: (s) => {
        const { outcome, after, kept } = readingsOf(s);
        return t(`co.said.${outcome}` as MessageKey, {
          left: going(after[0]),
          right: going(after[1]),
          kept: percent(kept),
        });
      },
    },
    step: 0.05,
    span: spanOf,
    tracks: [
      {
        id: "momentum",
        bars: true,
        name: t("co.track.momentum"),
        title: t("co.track.momentum.title"),
        yLabel: t("co.track.momentum.y"),
        lines: [
          { name: t("co.line.left"), at: during((x) => x.p[0]) },
          { name: t("co.line.right"), at: during((x) => x.p[1]) },
          { name: t("co.line.both"), at: during((x) => x.momentum) },
        ],
        range: (s) => axisFor(mostOf(s).momenta),
        label: (s) => {
          const [p0, p1] = readingsOf(s).momentum;
          return t("co.track.momentum.label", { p0: n3(p0), p1: n3(p1) });
        },
      },
      {
        id: "energy",
        bars: true,
        name: t("co.track.energy"),
        title: t("co.track.energy.title"),
        yLabel: t("co.track.energy.y"),
        lines: [
          { name: t("co.line.left"), at: during((x) => x.e[0]) },
          { name: t("co.line.right"), at: during((x) => x.e[1]) },
          { name: t("co.line.both"), at: during((x) => x.energy) },
        ],
        range: (s) => [0, roof(mostOf(s).energy * 1.15)],
        label: (s) =>
          t(s.bumper === "thread" ? "co.track.energy.apart" : "co.track.energy.label", {
            kept: percent(readingsOf(s).kept),
          }),
      },
      {
        id: "velocity",
        name: t("co.track.velocity"),
        title: t("co.track.velocity.title"),
        yLabel: t("co.track.velocity.y"),
        lines: [
          { name: t("co.line.left"), at: (s, time) => momentOf(s, time)?.v[0] ?? NaN },
          { name: t("co.line.right"), at: (s, time) => momentOf(s, time)?.v[1] ?? NaN },
        ],
        range: (s) => axisFor(mostOf(s).speeds),
        label: (s) => {
          const { after } = readingsOf(s);
          return t("co.track.velocity.label", { left: going(after[0]), right: going(after[1]) });
        },
      },
      {
        id: "place",
        name: t("co.track.place"),
        title: t("co.track.place.title"),
        yLabel: t("co.track.place.y"),
        lines: [
          { name: t("co.line.left"), at: (s, time) => momentOf(s, time)?.x[0] ?? NaN },
          { name: t("co.line.right"), at: (s, time) => momentOf(s, time)?.x[1] ?? NaN },
          { name: t("co.line.centre"), at: centreAt },
        ],
        range: () => [0, 2],
        label: (s) => {
          const at = runOf(s).meets;
          return at === undefined
            ? t("co.track.place.never")
            : t("co.track.place.label", { t: n2(at) });
        },
      },
    ],
  },
  controls: [
    {
      kind: "number",
      id: "left",
      label: t("co.mass.left"),
      unit: t("co.unit.g"),
      unitName: t("co.unit.gName"),
      spec: MASS,
      get: (s) => s.left,
      set: (s, v) => ({ ...s, left: snap(v, MASS) }),
    },
    {
      kind: "number",
      id: "leftSpeed",
      label: t("co.speed.left"),
      unit: t("co.unit.v"),
      unitName: t("co.unit.vName"),
      spec: LEFT_SPEED,
      get: (s) => s.leftSpeed,
      note: (s) => (s.bumper === "thread" ? t("co.speed.tied") : going(s.leftSpeed)),
      set: (s, v) => pushed(s, { leftSpeed: snap(v, LEFT_SPEED) }),
    },
    {
      kind: "number",
      id: "right",
      label: t("co.mass.right"),
      unit: t("co.unit.g"),
      unitName: t("co.unit.gName"),
      spec: MASS,
      get: (s) => s.right,
      set: (s, v) => ({ ...s, boxed: false, right: snap(v, MASS) }),
    },
    {
      kind: "number",
      id: "rightSpeed",
      label: t("co.speed.right"),
      unit: t("co.unit.v"),
      unitName: t("co.unit.vName"),
      spec: RIGHT_SPEED,
      note: (s) => (s.bumper === "thread" ? t("co.speed.tied") : going(s.rightSpeed)),
      get: (s) => s.rightSpeed,
      set: (s, v) => pushed(s, { rightSpeed: snap(v, RIGHT_SPEED) }),
    },
    {
      kind: "choice",
      id: "bumper",
      label: t("co.bumper"),
      options: (["spring", "rubber", "velcro", "thread"] as const).map((value) => ({
        value,
        label: t(`co.bumper.${value}`),
      })),
      note: (s) => t(`co.bumper.${s.bumper}.note`),
      get: (s) => s.bumper,
      set: (s, v) => ({ ...s, bumper: v as Bumper }),
    },
  ],
  actions: [],
  layers: [
    {
      id: "marks",
      label: t("co.tool.marks"),
      on: true,
      tool: { icon: "ruler", does: t("co.tool.marks.does") },
    },
    { id: "speeds", label: t("co.layer.speeds"), on: true },
    { id: "momenta", label: t("co.layer.momenta"), on: true },
    { id: "centre", label: t("co.layer.centre"), on: false },
    { id: "labels", label: t("co.layer.labels"), on: false },
  ],
  legend: [
    { group: "left", letter: "A", label: t("co.part.left") },
    { group: "right", letter: "B", label: t("co.part.right") },
    { group: "track", letter: "C", label: t("co.part.track") },
    { group: "blower", letter: "D", label: t("co.part.blower") },
  ],
  watch: (s) => ({
    value: n3(together(s, letGo(s)).momentum),
    unit: t("co.watch"),
  }),
  readings: (s) => {
    const r = readingsOf(s);
    if (r.outcome === "missed")
      return [{ id: "missed", label: t("co.read.meet"), value: t("co.read.missed"), status: true }];
    return [
      { id: "leftAfter", label: t("co.read.left"), value: going(r.after[0]) },
      { id: "rightAfter", label: t("co.read.right"), value: going(r.after[1]) },
      { id: "p0", label: t("co.read.p0"), value: `${n3(r.momentum[0])} kg m/s` },
      { id: "p1", label: t("co.read.p1"), value: `${n3(r.momentum[1])} kg m/s` },
      { id: "push", label: t("co.read.push"), value: `${pushOf(s)!.most.toFixed(1)} N` },
      {
        id: "lasts",
        label: t("co.read.lasts"),
        value: `${(pushOf(s)!.lasts * 1000).toFixed(1)} ms`,
      },
      { id: "e0", label: t("co.read.e0"), value: `${n3(r.energy[0])} J` },
      { id: "e1", label: t("co.read.e1"), value: `${n3(r.energy[1])} J` },
      {
        id: "kept",
        label: t(s.bumper === "thread" ? "co.read.fromCoil" : "co.read.kept"),
        value: `${percent(r.kept)}%`,
      },
    ];
  },
  graphs: [
    {
      id: "push",
      name: t("co.push.name"),
      title: t("co.push.title"),
      xLabel: t("co.push.x"),
      yLabel: t("co.push.y"),
      xMax: TOUCH_MS,
      yMax: (s) => roof((pushOf(s)?.most ?? 1) * 1.15),
      line: (s) => {
        const push = pushOf(s);
        if (!push)
          return [
            [0, 0],
            [TOUCH_MS, 0],
          ];
        const [when, lasts] = [push.when * 1000, push.lasts * 1000];
        const times = new Set([0, when, lasts]);
        for (let i = 1; i < 60; i++) times.add((lasts * i) / 60);
        // It ends as it lets go, however suddenly.
        return [
          ...[...times]
            .sort((a, b) => a - b)
            .map((ms): [number, number] => [ms, push.at(ms / 1000 - 1e-12 * ms)]),
          [lasts, 0],
          [TOUCH_MS, 0],
        ];
      },
      point: (s) => {
        const push = pushOf(s);
        return push ? [push.when * 1000, push.most] : [0, 0];
      },
      curve: (s) => [s.left, s.right, ...letGo(s), s.bumper].join(" "),
      caption: (s) => t("co.push.caption", { by: (pushOf(s)?.impulse ?? 0).toFixed(3) }),
      label: (s) => {
        const push = pushOf(s);
        return push
          ? t("co.push.label", {
              most: push.most.toFixed(1),
              ms: (push.lasts * 1000).toFixed(1),
            })
          : t("co.push.none");
      },
    },
    {
      id: "swap",
      name: t("co.graph.name"),
      title: t("co.graph.title"),
      xLabel: t("co.graph.x"),
      yLabel: t("co.graph.y"),
      xMax: 1.2,
      yMax: 1.2,
      line: () => [
        [0, 0],
        [1.2, 1.2],
      ],
      point: swapOf,
      // One line, whatever the gliders and the bumpers: that is the point of it.
      curve: () => "",
      caption: () => t("co.graph.caption"),
      label: (s) => {
        const [x, y] = swapOf(s);
        return t("co.graph.label", { x: n3(x), y: n3(y) });
      },
    },
    {
      id: "parting",
      name: t("co.parting.name"),
      title: t("co.parting.title"),
      xLabel: t("co.parting.x"),
      yLabel: t("co.parting.y"),
      xMax: 2,
      yMax: 2,
      line: (s) => [
        [0, 0],
        [2, 2 * GIVES_BACK[s.bumper]],
      ],
      point: partingOf,
      curve: (s) => s.bumper,
      caption: (s) =>
        s.bumper === "thread"
          ? t("co.parting.apart")
          : t("co.parting.caption", { kept: percent(GIVES_BACK[s.bumper]) }),
      label: (s) => {
        const [x, y] = partingOf(s);
        return t("co.parting.label", { x: n2(x), y: n2(y) });
      },
    },
  ],
  cases: COLLISION_CASES,
  happens: happensOf,
  puzzles: COLLISION_PUZZLES,
  walk: COLLISION_WALK,
  prompts: [
    {
      id: "swap",
      text: t("co.try.swap"),
      found: (s) => s.bumper === "spring" && s.rightSpeed === 0 && s.left === s.right,
      why: (s) => {
        const { before, after } = readingsOf(s);
        return t("co.try.swap.why", { v0: n2(before[0]), v1: n2(after[1]), rest: n2(after[0]) });
      },
    },
    {
      id: "back",
      text: t("co.try.back"),
      found: (s) => s.bumper !== "thread" && s.rightSpeed === 0 && readingsOf(s).after[0] < -0.02,
      why: (s) => {
        const { p } = together(s, readingsOf(s).after);
        return t("co.try.back.why", { left: n3(p[0]), right: n3(p[1]), all: n3(p[0] + p[1]) });
      },
    },
    {
      id: "stick",
      text: t("co.try.stick"),
      found: (s) => s.bumper === "velcro" && meets(s),
      why: (s) => {
        const r = readingsOf(s);
        return t("co.try.stick.why", {
          p0: n3(r.momentum[0]),
          p1: n3(r.momentum[1]),
          kept: percent(r.kept),
        });
      },
    },
    {
      id: "stop",
      text: t("co.try.stop"),
      found: (s) => s.bumper === "velcro" && Math.abs(together(s, letGo(s)).momentum) < 1e-9,
      why: (s) => {
        const { p } = together(s, letGo(s));
        return t("co.try.stop.why", { left: n3(p[0]), right: n3(p[1]) });
      },
    },
    {
      id: "apart",
      text: t("co.try.apart"),
      found: (s) => s.bumper === "thread" && s.left !== s.right,
      why: (s) => {
        const { after } = readingsOf(s);
        return t("co.try.apart.why", {
          left: n2(Math.abs(after[0])),
          right: n2(after[1]),
          p: n3(Math.abs(together(s, after).p[0])),
        });
      },
    },
  ],
  why: t("co.why"),
  timeNote: "",
  hint: t("co.figure.hint"),
  readout: (s) => {
    const { outcome, momentum: p } = readingsOf(s);
    return outcome === "missed"
      ? t("co.readout.missed")
      : t("co.readout", { p0: n3(p[0]), p1: n3(p[1]) });
  },
  encode: (s) => ({
    m1: String(s.left),
    m2: String(s.right),
    v1: s.leftSpeed.toFixed(2),
    v2: s.rightSpeed.toFixed(2),
    ends: s.bumper,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: Parameters<typeof snap>[1], or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const ends = p.get("ends");
    return {
      left: num("m1", MASS, initial.left),
      right: num("m2", MASS, initial.right),
      leftSpeed: num("v1", LEFT_SPEED, initial.leftSpeed),
      rightSpeed: num("v2", RIGHT_SPEED, initial.rightSpeed),
      bumper: ends !== null && Object.hasOwn(GIVES_BACK, ends) ? (ends as Bumper) : initial.bumper,
    };
  },
  same: (a, b) =>
    a.left === b.left &&
    a.right === b.right &&
    a.leftSpeed === b.leftSpeed &&
    a.rightSpeed === b.rightSpeed &&
    a.bumper === b.bumper &&
    Boolean(a.boxed) === Boolean(b.boxed),
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function Collisions() {
  return <SimulationScreen sim={COLLISIONS} />;
}
