"use client";

import {
  RESONANCE_TUBE_SETUP,
  ResonanceTubeFigure,
  TubeFrames,
  TubeInside,
} from "@pa/apparatus/resonance-tube";
import { forkPartials, type Ringing } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf, TUBE_CASES } from "./cases";
import {
  AIR,
  BENCH,
  BOOMING,
  fitted,
  FORK,
  FORKS,
  gapOf,
  loudnessCurve,
  peaksOf,
  reachIn,
  readingsOf,
  RULED,
  speedFromGap,
  TEMPERATURE,
  type TubeBench,
} from "./model";
import { TUBE_PUZZLES } from "./puzzles";
import { TUBE_WALK } from "./walk";

const one = (v: number) => v.toFixed(1);
const cm = (m: number) => (m * 100).toFixed(1);
const forkLabel = (f: number) => String(f);
const dbText = (db: number) =>
  (db > -0.5 ? "0" : Number.isFinite(db) ? db.toFixed(0) : "−∞").replace("-", "−");

/** Run `work` once the browser has painted the next frame; returns a cancel. */
function afterPaint(work: () => void) {
  let timer = 0;
  const frame = requestAnimationFrame(() => {
    timer = window.setTimeout(work, 0);
  });
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}

/** The bench tells the magnified view each frame it draws, so both show the same moment. */
const FRAMES = new TubeFrames();

/** The live figure, its sound and what it says. */
function Figure({ ctx }: { ctx: FigureContext<TubeBench> }) {
  const { state, set, actions, sounds, say } = ctx;
  const column = useRef<Ringing | undefined>(undefined);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // A strike: the fork's note, and the air column answering as loudly as it resonates. The sound
  // starts just after the next paint, so the press itself answers at once.
  const strikes = actions.strike ?? 0;
  const heard = useRef(0);
  const told = useRef(0);
  useEffect(() => {
    if (!strikes) return;
    const s = stateRef.current;
    if (told.current === strikes) return;
    told.current = strikes;
    const r = readingsOf(s);
    say(
      r.resonance
        ? t("rt.said.loud", { l: one(s.airColumn) })
        : s.unmarked
          ? t("rt.said.unmarked", { l: one(s.airColumn) })
          : t("rt.said.struck", { f: forkLabel(s.fork), l: one(s.airColumn) }),
    );
  }, [strikes, say]);
  useEffect(() => {
    const s = stateRef.current;
    // Each press sounds once: turning sound back on later does not replay it.
    if (!strikes || !sounds || heard.current === strikes) return;
    heard.current = strikes;
    return afterPaint(() => {
      sounds.play(forkPartials(s.fork, RESONANCE_TUBE_SETUP.tau), 0.3);
      column.current?.stop();
      column.current = sounds.play(
        [{ frequency: s.fork, gain: 0.7, decay: RESONANCE_TUBE_SETUP.tau }],
        readingsOf(s).loudness,
      );
    });
  }, [strikes, sounds]);
  // Moving the water while the fork rings makes the tube swell or fade, as in a lab.
  useEffect(() => {
    column.current?.level(readingsOf(state).loudness);
  }, [state]);
  useEffect(() => {
    if (!sounds) column.current?.stop();
  }, [sounds]);

  return (
    <ResonanceTubeFigure
      airColumn={state.airColumn / 100}
      open={state.open}
      fork={state.fork}
      temperatureC={state.temperature}
      rate={ctx.rate}
      paused={ctx.paused}
      layers={{
        wave: Boolean(ctx.layers.wave),
        air: Boolean(ctx.layers.air),
        nodes: Boolean(ctx.layers.nodes),
        endCorrection: Boolean(ctx.layers.end),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      strikes={strikes}
      still={ctx.still}
      label={t(state.open ? "rt.figure.labelOpen" : "rt.figure.label", { l: one(state.airColumn) })}
      valueText={t("rt.figure.value", { l: one(state.airColumn) })}
      onAirColumn={(m) => set(fitted({ ...stateRef.current, airColumn: snap(m * 100, AIR) }))}
      onStrike={() => ctx.act("strike")}
      ringing
      onFrame={FRAMES.tell}
    />
  );
}

/** Inside the tube, magnified: the moving air, with the tools the visitor has picked up. */
const inside = (ctx: FigureContext<TubeBench>) => (
  <TubeInside
    airColumn={ctx.state.airColumn / 100}
    open={ctx.state.open}
    apart={Boolean(ctx.layers.apart)}
    fork={ctx.state.fork}
    temperatureC={ctx.state.temperature}
    rate={ctx.rate}
    paused={ctx.paused}
    still={ctx.still}
    meter={Boolean(ctx.layers.meter)}
    ruler={Boolean(ctx.layers.ruler)}
    waves={Boolean(ctx.layers.waves)}
    probe={ctx.state.probe}
    ends={ctx.state.ends}
    onProbe={(probe) => ctx.set({ ...ctx.state, probe })}
    onEnds={(ends) => ctx.set({ ...ctx.state, ends })}
    frames={FRAMES}
    words={INSIDE_WORDS}
  />
);
const INSIDE_WORDS = {
  title: t("rt.in.title"),
  squeezed: t("rt.in.squeezed"),
  stretched: t("rt.in.stretched"),
  down: [t("rt.in.down"), t("rt.in.downShort")] as const,
  up: [t("rt.in.up"), t("rt.in.upShort")] as const,
  sum: [t("rt.in.sum"), t("rt.in.sumShort")] as const,
  echoes: [
    [t("rt.in.first"), t("rt.in.firstShort")],
    [t("rt.in.second"), t("rt.in.secondShort")],
    [t("rt.in.third"), t("rt.in.thirdShort")],
  ] as const,
  here: t("rt.in.here"),
  meter: t("rt.in.meter"),
  meterValue: (d: string, q: string) => t("rt.in.meterValue", { d, q }),
  ends: [t("rt.in.top"), t("rt.in.bottom")] as const,
  endValue: (d: string, gap: string) => t("rt.in.endValue", { d, gap }),
};

const resonanceText = (n: number) =>
  n === 0
    ? t("rt.read.off")
    : n === 1
      ? t("rt.read.first")
      : n === 2
        ? t("rt.read.second")
        : t("rt.read.nth", { n });

const peaksText = (s: TubeBench) => peaksOf(s).map(one).join(" cm, ");

export const RESONANCE_TUBE: Simulation<TubeBench> = {
  id: "resonance-tube",
  name: t("rt.name"),
  subtitle: t("rt.on"),
  colour: "var(--pa-topic-waves)",
  question: t("rt.question"),
  lead: t("rt.lead"),
  initial: BENCH,
  rate: 0.001,
  controls: [
    {
      kind: "number",
      id: "air",
      label: t("rt.air"),
      unit: t("rt.unit.cm"),
      unitName: t("rt.unit.cmName"),
      spec: AIR,
      get: (s) => s.airColumn,
      note: (s) => {
        const [lo, hi] = reachIn(s);
        return s.open ? t("rt.air.open", { lo, hi }) : t("rt.air.closed");
      },
      set: (s, airColumn) => fitted({ ...s, airColumn: snap(airColumn, AIR) }),
    },
    {
      kind: "choice",
      id: "bottom",
      label: t("rt.bottom"),
      options: [
        { value: "water", label: t("rt.bottom.water") },
        { value: "open", label: t("rt.bottom.open") },
      ],
      get: (s) => (s.open ? "open" : "water"),
      set: (s, v) => fitted({ ...s, open: v === "open" }),
    },
    {
      kind: "number",
      id: "fork",
      label: t("rt.fork"),
      unit: t("rt.unit.hz"),
      unitName: t("rt.unit.hzName"),
      spec: FORK,
      presets: { label: t("rt.fork.set"), values: FORKS },
      note: (s) => t("rt.fork.note", { lambda: readingsOf(s).lambda.toFixed(3) }),
      get: (s) => s.fork,
      set: (s, fork) => ({ ...s, unmarked: false, fork: snap(fork, FORK) }),
    },
    {
      kind: "number",
      id: "temperature",
      label: t("rt.temperature"),
      unit: t("rt.unit.c"),
      unitName: t("rt.unit.cName"),
      spec: TEMPERATURE,
      get: (s) => s.temperature,
      set: (s, temperature) => ({ ...s, temperature: snap(temperature, TEMPERATURE) }),
    },
  ],
  actions: [{ id: "strike", label: t("rt.strike") }],
  layers: [
    {
      id: "meter",
      label: t("rt.tool.meter"),
      on: true,
      tool: { icon: "meter", does: t("rt.tool.meter.does") },
    },
    {
      id: "ruler",
      label: t("rt.tool.ruler"),
      on: false,
      tool: { icon: "ruler", does: t("rt.tool.ruler.does") },
    },
    {
      id: "waves",
      label: t("rt.tool.waves"),
      on: false,
      tool: { icon: "waves", does: t("rt.tool.waves.does") },
    },
    { id: "wave", label: t("rt.layer.wave"), on: true },
    { id: "apart", label: t("rt.layer.apart"), on: false },
    { id: "air", label: t("rt.layer.air"), on: true },
    { id: "nodes", label: t("rt.layer.nodes"), on: true },
    { id: "end", label: t("rt.layer.end"), on: false },
    { id: "labels", label: t("rt.layer.labels"), on: false },
  ],
  legend: [
    { group: "tube", letter: "A", label: t("rt.part.tube") },
    { group: "reservoir", letter: "B", label: t("rt.part.reservoir") },
    { group: "fork", letter: "C", label: t("rt.part.fork") },
    { group: "rule", letter: "D", label: t("rt.part.rule") },
    { group: "thermometer", letter: "E", label: t("rt.part.thermometer") },
    { group: "stand", letter: "F", label: t("rt.part.stand") },
  ],
  watch: (s) => ({
    value: (readingsOf(s).loudness * 100).toFixed(0),
    unit: t("rt.watch"),
  }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "speed", label: t("rt.read.speed"), value: `${one(r.speed)} m/s` },
      { id: "lambda", label: t("rt.read.lambda"), value: `${r.lambda.toFixed(3)} m` },
      { id: "e", label: t("rt.read.end"), value: `${cm(r.e)} cm` },
      {
        id: "l1",
        label: t(s.open ? "rt.read.l1Open" : "rt.read.l1"),
        value: r.l1 === undefined ? t("rt.read.none") : `${cm(r.l1)} cm`,
      },
      {
        id: "l2",
        label: t(s.open ? "rt.read.l2Open" : "rt.read.l2"),
        value: r.l2 === undefined ? t("rt.read.none") : `${cm(r.l2)} cm`,
      },
      { id: "loudness", label: t("rt.read.loudness"), value: `${dbText(r.db)} dB` },
      { id: "match", label: t("rt.read.match"), value: resonanceText(r.resonance), status: true },
    ];
  },
  graphs: [
    {
      id: "loudness",
      name: t("rt.graph.name"),
      title: t("rt.graph.title"),
      xLabel: t("rt.graph.x"),
      yLabel: t("rt.graph.y"),
      xMax: 100,
      yMax: 1.12,
      line: loudnessCurve,
      point: (s) => [s.airColumn, readingsOf(s).loudness],
      curve: (s) => `${s.fork} ${s.temperature} ${s.open}`,
      caption: (s) =>
        peaksOf(s).length > 1
          ? t("rt.graph.caption", { peaks: peaksText(s), half: cm(readingsOf(s).lambda / 2) })
          : t("rt.graph.captionOne", { peaks: peaksText(s) }),
      label: (s) =>
        t("rt.graph.label", {
          f: forkLabel(s.fork),
          peaks: peaksText(s),
          x: one(s.airColumn),
          y: readingsOf(s).loudness.toFixed(2),
        }),
    },
  ],
  cases: TUBE_CASES,
  happens: happensOf,
  puzzles: TUBE_PUZZLES,
  walk: TUBE_WALK,
  prompts: [
    {
      id: "first",
      text: t("rt.try.first"),
      found: (s) => !s.open && readingsOf(s).resonance === 1 && readingsOf(s).loudness >= BOOMING,
      why: (s) => t("rt.try.first.why", { l: one(s.airColumn) }),
    },
    {
      id: "second",
      text: t("rt.try.second"),
      found: (s) => !s.open && readingsOf(s).resonance === 2 && readingsOf(s).loudness >= BOOMING,
      why: (s) => {
        const r = readingsOf(s);
        return t("rt.try.second.why", {
          l2: one(s.airColumn),
          l1: cm(r.l1 ?? Number.NaN),
          e: cm(r.e),
        });
      },
    },
    {
      id: "gap",
      text: (s) => {
        const { l1, l2 } = readingsOf(s);
        return l1 === undefined || l2 === undefined
          ? t("rt.try.gap.none")
          : t("rt.try.gap", { a: cm(l1), b: cm(l2) });
      },
      found: (s, _, layers) =>
        Boolean(layers.ruler) && Math.abs(gapOf(s) - readingsOf(s).lambda / 2) < RULED,
      why: (s) =>
        t("rt.try.gap.why", {
          gap: cm(gapOf(s)),
          f: forkLabel(s.fork),
          v: (speedFromGap(s) ?? Number.NaN).toFixed(0),
        }),
    },
    {
      id: "warm",
      text: t("rt.try.warm"),
      found: (s, before) => {
        const { resonance: n, l1 } = readingsOf(s);
        return (
          n > 0 &&
          l1 !== undefined &&
          readingsOf({ ...s, temperature: s.temperature - 10 }).l1 !== undefined &&
          before.some(
            (b) =>
              b.fork === s.fork &&
              b.open === s.open &&
              s.temperature - b.temperature >= 10 &&
              readingsOf(b).resonance === n,
          )
        );
      },
      why: (s) => {
        const cool = readingsOf({ ...s, temperature: s.temperature - 10 });
        const warm = readingsOf(s);
        return t("rt.try.warm.why", {
          v0: one(cool.speed),
          v1: one(warm.speed),
          a: cm(cool.l1 ?? Number.NaN),
          b: cm(warm.l1 ?? Number.NaN),
        });
      },
    },
    {
      id: "open",
      text: t("rt.try.open"),
      found: (s) => s.open && readingsOf(s).resonance === 1 && readingsOf(s).loudness >= BOOMING,
      why: (s) => {
        const closed = readingsOf({ ...s, open: false }).l1;
        return t("rt.try.open.why", { l: one(s.airColumn), closed: cm(closed ?? Number.NaN) });
      },
    },
  ],
  why: t("rt.why"),
  timeNote: t("rt.time.note"),
  hint: t("rt.figure.hint"),
  readout: (s) => {
    const r = readingsOf(s);
    return r.resonance
      ? t("rt.readout.resonance", { l: one(s.airColumn), n: r.resonance })
      : t("rt.readout.fork", { l: one(s.airColumn), f: forkLabel(s.fork), db: dbText(r.db) });
  },
  encode: (s) => ({
    l: s.airColumn.toFixed(1),
    fork: String(s.fork),
    t: String(s.temperature),
    end: s.open ? "open" : "water",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const l = num("l");
    const fork = num("fork");
    const temperature = num("t");
    return fitted({
      ...initial,
      open: p.get("end") === "open",
      airColumn: l === undefined ? initial.airColumn : snap(l, AIR),
      fork: fork === undefined ? initial.fork : snap(fork, FORK),
      temperature: temperature === undefined ? initial.temperature : snap(temperature, TEMPERATURE),
    });
  },
  same: (a, b) =>
    a.airColumn === b.airColumn &&
    a.fork === b.fork &&
    a.temperature === b.temperature &&
    a.open === b.open &&
    Boolean(a.unmarked) === Boolean(b.unmarked),
  figure: (ctx) => <Figure ctx={ctx} />,
  inside,
};

export function ResonanceTube() {
  return <SimulationScreen sim={RESONANCE_TUBE} />;
}
