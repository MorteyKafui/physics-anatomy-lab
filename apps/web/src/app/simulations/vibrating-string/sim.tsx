"use client";

import { SONOMETER_SETUP, SonometerFigure } from "@pa/apparatus/sonometer";
import { forkPartials, pluckPartials, type Ringing } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";
import { sonometerWireById } from "@pa/physics";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  answer,
  f1With,
  FORK,
  FORKS,
  INITIAL,
  LENGTH,
  LOAD,
  noteCurve,
  readingsOf,
  SAME_NOTE,
  WIRES,
  type StringState,
} from "./model";
import { STRING_WALK } from "./walk";

const one = (v: number) => v.toFixed(1);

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
const forkLabel = (f: number) => String(f);

/** The live figure, its sound and what it says. */
function Figure({ ctx }: { ctx: FigureContext<StringState> }) {
  const { state, set, actions, sounds, say } = ctx;
  const r = readingsOf(state);
  const wire = useRef<Ringing | undefined>(undefined);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // A strike: the fork's note, and the wire singing along as loudly as it answers the fork. The
  // sound starts just after the next paint, so the press itself answers at once (the first sound
  // also makes the audio context, which takes a moment).
  const strikes = actions.strike ?? 0;
  const heard = useRef({ strikes: 0, plucks: 0 });
  useEffect(() => {
    // Each press sounds once: turning sound back on later does not replay it.
    if (!strikes || !sounds || heard.current.strikes === strikes) return;
    heard.current.strikes = strikes;
    const s = stateRef.current;
    return afterPaint(() => {
      sounds.play(forkPartials(s.fork, SONOMETER_SETUP.tau), 0.35);
      wire.current?.stop();
      wire.current = sounds.play(
        [{ frequency: s.fork, gain: 0.6, decay: SONOMETER_SETUP.tau }],
        answer(s),
      );
    });
  }, [strikes, sounds]);
  // Moving the bridge while the fork rings makes the box swell or fade, as on a real sonometer.
  useEffect(() => {
    wire.current?.level(answer(state));
  }, [state]);
  useEffect(() => {
    if (!sounds) wire.current?.stop();
  }, [sounds]);

  const plucks = actions.pluck ?? 0;
  useEffect(() => {
    if (!plucks) return;
    const { f1 } = readingsOf(stateRef.current);
    say(t("vs.said.plucked", { f: one(f1) }));
    if (!sounds || heard.current.plucks === plucks) return;
    heard.current.plucks = plucks;
    return afterPaint(() => sounds.play(pluckPartials(f1, SONOMETER_SETUP.q), 0.5));
  }, [plucks, sounds, say]);

  return (
    <SonometerFigure
      mu={r.mu}
      load={state.load}
      length={state.length / 100}
      fork={state.fork}
      rate={ctx.rate}
      paused={ctx.paused}
      layers={{
        enlarged: Boolean(ctx.layers.enlarged),
        nodes: Boolean(ctx.layers.nodes),
        travelling: Boolean(ctx.layers.travelling),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      strikes={strikes}
      plucks={plucks}
      still={ctx.still}
      label={t("vs.figure.label", { l: one(state.length) })}
      onLength={(l) => set({ ...stateRef.current, length: snap(l * 100, LENGTH) })}
      onStrike={() => ctx.act("strike")}
      onRider={(thrown) => {
        // A strike reseats the rider and says so, so the last strike's news never lingers; at
        // resonance the rider is thrown a moment later and that is said instead.
        const vars = { l: one(stateRef.current.length), f: forkLabel(stateRef.current.fork) };
        say(t(thrown ? "vs.said.thrown" : "vs.said.struck", vars));
      }}
    />
  );
}

const resonanceText = (n: number) =>
  n === 0
    ? t("vs.read.off")
    : n === 1
      ? t("vs.read.resonance")
      : n % 2 === 0
        ? t("vs.read.resonanceNode", { n })
        : t("vs.read.resonanceN", { n });

/** A graph's line is for one wire and one load. */
const curve = (s: StringState) => `${s.wire} ${s.load}`;

/** The set-up the visitor had with the same wire and load at twice this length, if they had one. */
const twiceAsLong = (s: StringState, before: readonly StringState[]) =>
  before.find(
    (b) => b.wire === s.wire && b.load === s.load && Math.abs(b.length / s.length - 2) < 0.03,
  );

export const VIBRATING_STRING: Simulation<StringState> = {
  id: "vibrating-string",
  name: t("vs.name"),
  subtitle: t("vs.on"),
  colour: "var(--pa-topic-waves)",
  question: t("vs.question"),
  lead: t("vs.lead"),
  initial: INITIAL,
  rate: 0.001,
  controls: [
    {
      kind: "number",
      id: "load",
      label: t("vs.load"),
      unit: t("vs.unit.kg"),
      unitName: t("vs.unit.kgName"),
      spec: LOAD,
      get: (s) => s.load,
      set: (s, load) => ({ ...s, load: snap(load, LOAD) }),
    },
    {
      kind: "number",
      id: "length",
      label: t("vs.length"),
      unit: t("vs.unit.cm"),
      unitName: t("vs.unit.cmName"),
      spec: LENGTH,
      get: (s) => s.length,
      set: (s, length) => ({ ...s, length: snap(length, LENGTH) }),
    },
    {
      kind: "choice",
      id: "wire",
      label: t("vs.wire"),
      options: WIRES.map((w) => ({ value: w.id, label: `${w.swg} SWG` })),
      note: (s) => {
        const w = sonometerWireById(s.wire);
        return t("vs.wire.note", { swg: w?.swg ?? "", mu: (readingsOf(s).mu * 1000).toFixed(3) });
      },
      get: (s) => s.wire,
      set: (s, wire) => ({ ...s, wire }),
    },
    {
      kind: "number",
      id: "fork",
      label: t("vs.fork"),
      unit: t("vs.unit.hz"),
      unitName: t("vs.unit.hzName"),
      spec: FORK,
      presets: { label: t("vs.fork.set"), values: FORKS },
      get: (s) => s.fork,
      set: (s, fork) => ({ ...s, fork: snap(fork, FORK) }),
    },
  ],
  actions: [
    { id: "pluck", label: t("vs.pluck") },
    { id: "strike", label: t("vs.strike") },
  ],
  layers: [
    { id: "enlarged", label: t("vs.layer.enlarged"), on: true },
    { id: "nodes", label: t("vs.layer.nodes"), on: true },
    {
      id: "travelling",
      label: t("vs.layer.travelling"),
      on: false,
      tool: { icon: "waves", does: t("vs.layer.travelling.does") },
    },
    { id: "labels", label: t("vs.layer.labels"), on: false },
  ],
  legend: [
    { group: "box", letter: "A", label: t("vs.part.box") },
    { group: "fixed", letter: "B", label: t("vs.part.fixed") },
    { group: "mover", letter: "C", label: t("vs.part.mover") },
    { group: "wire", letter: "D", label: t("vs.part.wire") },
    { group: "pulley", letter: "E", label: t("vs.part.pulley") },
    { group: "hanger", letter: "F", label: t("vs.part.hanger") },
    { group: "rider", letter: "G", label: t("vs.part.rider") },
    { group: "fork", letter: "H", label: t("vs.part.fork") },
    { group: "scale", letter: "I", label: t("vs.part.scale") },
  ],
  watch: (s) => ({ value: readingsOf(s).f1.toFixed(0), unit: t("vs.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "tension", label: t("vs.read.tension"), value: `${one(r.tension)} N` },
      { id: "speed", label: t("vs.read.speed"), value: `${one(r.speed)} m/s` },
      { id: "f1", label: t("vs.read.f1"), value: `${one(r.f1)} Hz` },
      { id: "lambda", label: t("vs.read.lambda"), value: `${r.lambda.toFixed(3)} m` },
      { id: "match", label: t("vs.read.match"), value: resonanceText(r.resonance), status: true },
    ];
  },
  graphs: [
    {
      id: "length",
      name: t("vs.note.name"),
      title: t("vs.note.title"),
      xLabel: t("vs.note.x"),
      yLabel: t("vs.note.y"),
      xMin: 10,
      xMax: 70,
      yMax: 600,
      line: noteCurve,
      point: (s) => [s.length, readingsOf(s).f1],
      curve,
      caption: () => t("vs.note.caption"),
      label: (s) => t("vs.note.label", { x: one(s.length), y: one(readingsOf(s).f1) }),
    },
    {
      // Against 1/l the line is straight, and its slope is half the wave's speed.
      id: "inverse",
      name: t("vs.graph.name"),
      title: t("vs.graph.title"),
      xLabel: t("vs.graph.x"),
      yLabel: t("vs.graph.y"),
      xMax: 10,
      // The steepest line the controls can make (5 kg on 32 SWG) still fits.
      yMax: 1800,
      line: (s) => [
        [0, 0],
        [10, (readingsOf(s).speed / 2) * 10],
      ],
      point: (s) => [100 / s.length, readingsOf(s).f1],
      curve,
      caption: (s) => t("vs.graph.caption", { slope: one(readingsOf(s).speed / 2) }),
      label: (s) =>
        t("vs.graph.label", {
          slope: one(readingsOf(s).speed / 2),
          x: (100 / s.length).toFixed(2),
          y: one(readingsOf(s).f1),
        }),
    },
  ],
  walk: STRING_WALK,
  prompts: [
    {
      id: "match",
      text: t("vs.try.match"),
      found: (s) => Math.abs(readingsOf(s).f1 - 256) < SAME_NOTE,
      why: (s) =>
        t("vs.try.match.why", {
          f: readingsOf(s).f1.toFixed(0),
          l: one(s.length),
          m: one(s.load),
        }),
    },
    {
      id: "half",
      text: t("vs.try.half"),
      found: (s, before) => twiceAsLong(s, before) !== undefined,
      why: (s, before) =>
        t("vs.try.half.why", {
          f0: readingsOf(twiceAsLong(s, before) ?? s).f1.toFixed(0),
          f: readingsOf(s).f1.toFixed(0),
        }),
    },
    {
      id: "load4",
      text: t("vs.try.load"),
      found: (s, before) =>
        before.some(
          (b) =>
            b.wire === s.wire &&
            Math.abs(b.length - s.length) < 0.05 &&
            Math.abs(s.load / b.load - 4) < 0.03,
        ),
      why: (s) =>
        t("vs.try.load.why", { ratio: (readingsOf(s).f1 / f1With(s, s.load / 4)).toFixed(2) }),
    },
    {
      id: "loops",
      text: t("vs.try.loops"),
      found: (s) => s.fork === 256 && readingsOf(s).resonance === 2,
      why: (s) => t("vs.try.loops.why", { l: one(s.length) }),
    },
  ],
  why: t("vs.why"),
  timeNote: t("vs.time.note"),
  hint: t("vs.figure.hint"),
  readout: (s) => {
    const r = readingsOf(s);
    return r.resonance
      ? t("vs.readout.resonance", { l: one(s.length), n: r.resonance })
      : t("vs.readout.fork", { l: one(s.length), f: forkLabel(s.fork) });
  },
  encode: (s) => ({
    load: s.load.toFixed(1),
    l: s.length.toFixed(1),
    wire: s.wire,
    fork: String(s.fork),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const load = num("load");
    const length = num("l");
    const fork = num("fork");
    const wire = p.get("wire");
    return {
      load: load === undefined ? initial.load : snap(load, LOAD),
      length: length === undefined ? initial.length : snap(length, LENGTH),
      wire: wire && WIRES.some((w) => w.id === wire) ? wire : initial.wire,
      fork: fork === undefined ? initial.fork : snap(fork, FORK),
    };
  },
  same: (a, b) =>
    a.load === b.load && a.length === b.length && a.wire === b.wire && a.fork === b.fork,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function VibratingString() {
  return <SimulationScreen sim={VIBRATING_STRING} />;
}
