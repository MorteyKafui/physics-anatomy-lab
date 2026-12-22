"use client";

import { RESONANCE_TUBE_SETUP, ResonanceTubeFigure } from "@pa/apparatus/resonance-tube";
import { forkPartials, type Ringing } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  AIR,
  FORKS,
  INITIAL,
  loudnessCurve,
  peaksOf,
  readingsOf,
  speedFromTwo,
  TEMPERATURE,
  type TubeState,
} from "./model";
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

/** The live figure, its sound and what it says. */
function Figure({ ctx }: { ctx: FigureContext<TubeState> }) {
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
      label={t("rt.figure.label", { l: one(state.airColumn) })}
      valueText={t("rt.figure.value", { l: one(state.airColumn) })}
      onAirColumn={(m) => set({ ...stateRef.current, airColumn: snap(m * 100, AIR) })}
      onStrike={() => ctx.act("strike")}
    />
  );
}

const resonanceText = (n: number) =>
  n === 0
    ? t("rt.read.off")
    : n === 1
      ? t("rt.read.first")
      : n === 2
        ? t("rt.read.second")
        : t("rt.read.nth", { n });

const peaksText = (s: TubeState) => peaksOf(s).map(one).join(" cm, ");

export const RESONANCE_TUBE: Simulation<TubeState> = {
  id: "resonance-tube",
  name: t("rt.name"),
  subtitle: t("rt.on"),
  colour: "var(--pa-topic-waves)",
  initial: INITIAL,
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
      set: (s, airColumn) => ({ ...s, airColumn: snap(airColumn, AIR) }),
    },
    {
      kind: "choice",
      id: "fork",
      label: t("rt.fork"),
      unit: t("rt.unit.hz"),
      options: FORKS.map((f) => ({ value: String(f), label: forkLabel(f) })),
      note: (s) => t("rt.fork.note", { lambda: readingsOf(s).lambda.toFixed(3) }),
      get: (s) => String(s.fork),
      set: (s, fork) => ({ ...s, fork: Number(fork) }),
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
    { kind: "action", id: "strike", label: t("rt.strike") },
  ],
  layers: [
    { id: "wave", label: t("rt.layer.wave"), on: true },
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
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "speed", label: t("rt.read.speed"), value: `${one(r.speed)} m/s` },
      { id: "lambda", label: t("rt.read.lambda"), value: `${r.lambda.toFixed(3)} m` },
      { id: "e", label: t("rt.read.end"), value: `${cm(r.e)} cm` },
      {
        id: "l1",
        label: t("rt.read.l1"),
        value: r.l1 === undefined ? t("rt.read.none") : `${cm(r.l1)} cm`,
      },
      {
        id: "l2",
        label: t("rt.read.l2"),
        value: r.l2 === undefined ? t("rt.read.none") : `${cm(r.l2)} cm`,
      },
      { id: "loudness", label: t("rt.read.loudness"), value: `${dbText(r.db)} dB` },
      { id: "match", label: t("rt.read.match"), value: resonanceText(r.resonance), status: true },
    ];
  },
  graph: (s) => {
    const r = readingsOf(s);
    const peaks = peaksOf(s);
    const xMax = 100;
    return {
      title: t("rt.graph.title"),
      caption:
        peaks.length > 1
          ? t("rt.graph.caption", { peaks: peaksText(s), half: cm(r.lambda / 2) })
          : t("rt.graph.captionOne", { peaks: peaksText(s) }),
      label: t("rt.graph.label", {
        f: forkLabel(s.fork),
        peaks: peaksText(s),
        x: one(s.airColumn),
        y: r.loudness.toFixed(2),
      }),
      xLabel: t("rt.graph.x"),
      yLabel: t("rt.graph.y"),
      xMax,
      yMax: 1.2,
      line: loudnessCurve(s),
      point: [s.airColumn, r.loudness],
    };
  },
  walk: TUBE_WALK,
  prompts: [
    {
      id: "first",
      text: t("rt.try.first"),
      found: (s) => s.fork === 256 && readingsOf(s).resonance === 1,
      why: (s) => {
        const low = readingsOf({ ...s, fork: 256 });
        const high = readingsOf({ ...s, fork: 512 });
        return t("rt.try.first.why", {
          low: cm(low.l1 ?? Number.NaN),
          high: cm(high.l1 ?? Number.NaN),
          e: cm(low.e),
        });
      },
    },
    {
      id: "second",
      text: t("rt.try.second"),
      found: (s) => readingsOf(s).resonance === 2,
      why: (s) => {
        const r = readingsOf(s);
        return t("rt.try.second.why", {
          l2: cm(r.l2 ?? Number.NaN),
          three: cm(3 * (r.l1 ?? Number.NaN)),
          e: cm(r.e),
          v: one(speedFromTwo(s) ?? Number.NaN),
        });
      },
    },
    {
      id: "warm",
      text: t("rt.try.warm"),
      found: (s, before) => {
        const n = readingsOf(s).resonance;
        return (
          n > 0 &&
          before.some(
            (b) =>
              b.fork === s.fork &&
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
    return {
      airColumn: l === undefined ? initial.airColumn : snap(l, AIR),
      fork: fork !== undefined && FORKS.includes(fork) ? fork : initial.fork,
      temperature: temperature === undefined ? initial.temperature : snap(temperature, TEMPERATURE),
    };
  },
  same: (a, b) =>
    a.airColumn === b.airColumn && a.fork === b.fork && a.temperature === b.temperature,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function ResonanceTube() {
  return <SimulationScreen sim={RESONANCE_TUBE} />;
}
