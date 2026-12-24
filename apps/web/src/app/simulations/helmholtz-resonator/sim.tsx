"use client";

import { HelmholtzFigure } from "@pa/apparatus/helmholtz";
import type { HeldTone } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  f0Of,
  FLASK,
  FREQUENCY,
  INITIAL,
  loudnessCurve,
  noteCurve,
  onDial,
  readingsOf,
  TEMPERATURE,
  WATER,
  type FlaskState,
} from "./model";
import { FLASK_PUZZLES } from "./puzzles";
import { FLASK_WALK } from "./walk";

const one = (v: number) => v.toFixed(1);
const whole = (v: number) => v.toFixed(0);
const dbText = (db: number) => (db > -0.5 ? "0" : db.toFixed(0)).replace("-", "−");
/** How long "Play the note" sounds the generator, s. */
const NOTE_SECONDS = 3;
/** The speaker is heard a little on its own; the flask adds the rest at resonance. */
const heard = (loudness: number) => 0.12 + 0.88 * loudness;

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
function Figure({ ctx }: { ctx: FigureContext<FlaskState> }) {
  const { state, set, actions, sounds, say } = ctx;
  const tone = useRef<HeldTone | undefined>(undefined);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // "Play the note": the generator sounds for a few seconds, as loud as the flask answers.
  const plays = actions.play ?? 0;
  const told = useRef(0);
  useEffect(() => {
    if (!plays || told.current === plays) return;
    told.current = plays;
    const s = stateRef.current;
    const r = readingsOf(s);
    say(
      r.side === 0
        ? t("hz.said.loud", { f: one(s.frequency) })
        : t("hz.said.play", {
            f: one(s.frequency),
            side: t(r.side < 0 ? "hz.said.higher" : "hz.said.lower"),
          }),
    );
  }, [plays, say]);
  const played = useRef(0);
  useEffect(() => {
    if (!plays || !sounds || played.current === plays) return;
    played.current = plays;
    const s = stateRef.current;
    return afterPaint(() => {
      tone.current?.stop();
      tone.current = sounds.hold(s.frequency, 0.35, NOTE_SECONDS);
      tone.current?.level(heard(readingsOf(s).loudness));
    });
  }, [plays, sounds]);
  // Tuning or pouring while the note plays changes what is heard, as on a real bench.
  useEffect(() => {
    tone.current?.frequency(state.frequency);
    tone.current?.level(heard(readingsOf(state).loudness));
  }, [state]);
  useEffect(() => {
    if (!sounds) tone.current?.stop();
  }, [sounds]);

  // "Tune to resonance": the generator's dial set to the flask's note.
  const tunes = actions.tune ?? 0;
  const tuned = useRef(0);
  useEffect(() => {
    if (!tunes || tuned.current === tunes) return;
    tuned.current = tunes;
    const s = stateRef.current;
    const f = onDial(f0Of(s));
    set({ ...s, frequency: f });
    say(t("hz.said.tuned", { f: one(f) }));
  }, [tunes, set, say]);

  const r = readingsOf(state);
  return (
    <HelmholtzFigure
      water={state.water}
      frequency={state.frequency}
      temperatureC={state.temperature}
      covered={Boolean(state.covered)}
      rate={ctx.rate}
      paused={ctx.paused}
      layers={{
        plug: Boolean(ctx.layers.plug),
        spring: Boolean(ctx.layers.spring),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      still={ctx.still}
      label={t("hz.figure.label")}
      valueText={
        state.covered
          ? t("hz.figure.covered", { f: one(state.frequency) })
          : t("hz.figure.value", { f: one(state.frequency), f0: one(r.f0) })
      }
      onFrequency={(f) => set({ ...stateRef.current, frequency: snap(f, FREQUENCY) })}
      onWater={(w) => {
        // What is under the cloth stays as it is.
        if (!stateRef.current.covered) set({ ...stateRef.current, water: snap(w, WATER) });
      }}
      onPlay={() => ctx.act("play")}
    />
  );
}

/** The set-up that sang before, with at least 50 cm³ more or less water in it. */
const sangBefore = (s: FlaskState, before: readonly FlaskState[]) =>
  before.findLast((b) => readingsOf(b).side === 0 && Math.abs(b.water - s.water) >= 50);

const sideText = (side: -1 | 0 | 1) =>
  side === 0 ? t("hz.read.on") : side < 0 ? t("hz.read.below") : t("hz.read.above");

export const HELMHOLTZ_RESONATOR: Simulation<FlaskState> = {
  id: "helmholtz-resonator",
  name: t("hz.name"),
  subtitle: t("hz.on"),
  colour: "var(--pa-topic-waves)",
  question: t("hz.question"),
  lead: t("hz.lead"),
  initial: INITIAL,
  rate: 0.001,
  controls: [
    {
      kind: "number",
      id: "water",
      label: t("hz.water"),
      unit: t("hz.unit.cm3"),
      unitName: t("hz.unit.cm3Name"),
      spec: WATER,
      get: (s) => s.water,
      set: (s, water) => ({ ...s, water: snap(water, WATER) }),
    },
    {
      kind: "number",
      id: "frequency",
      label: t("hz.frequency"),
      unit: t("hz.unit.hz"),
      unitName: t("hz.unit.hzName"),
      spec: FREQUENCY,
      get: (s) => s.frequency,
      set: (s, frequency) => ({ ...s, frequency: snap(frequency, FREQUENCY) }),
    },
    {
      kind: "number",
      id: "temperature",
      label: t("hz.temperature"),
      unit: t("hz.unit.c"),
      unitName: t("hz.unit.cName"),
      spec: TEMPERATURE,
      get: (s) => s.temperature,
      set: (s, temperature) => ({ ...s, temperature: snap(temperature, TEMPERATURE) }),
    },
  ],
  happens: happensOf,
  puzzles: FLASK_PUZZLES,
  actions: [
    { id: "play", label: t("hz.play") },
    // It would give the first answer away; once that is found, it saves the visitor's time.
    { id: "tune", label: t("hz.tune"), after: "sing" },
  ],
  layers: [
    { id: "plug", label: t("hz.layer.plug"), on: true },
    { id: "spring", label: t("hz.layer.spring"), on: true },
    { id: "labels", label: t("hz.layer.labels"), on: false },
  ],
  legend: [
    { group: "flask", letter: "A", label: t("hz.part.flask") },
    { group: "water", letter: "B", label: t("hz.part.water") },
    { group: "cork", letter: "C", label: t("hz.part.cork") },
    { group: "stand", letter: "D", label: t("hz.part.stand") },
    { group: "speaker", letter: "E", label: t("hz.part.speaker") },
    { group: "generator", letter: "F", label: t("hz.part.generator") },
    { group: "cylinder", letter: "G", label: t("hz.part.cylinder") },
    { group: "meter", letter: "H", label: t("hz.part.meter") },
  ],
  watch: (s) => ({
    value: (readingsOf(s).loudness * 100).toFixed(0),
    unit: t("hz.watch"),
  }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "speed", label: t("hz.read.speed"), value: `${one(r.speed)} m/s` },
      { id: "air", label: t("hz.read.air"), value: `${whole(r.air * 1e6)} cm³` },
      {
        id: "neck",
        label: t("hz.read.neck"),
        value: t("hz.read.neckValue", {
          a: (r.area * 1e4).toFixed(2),
          l: (r.neck * 100).toFixed(2),
        }),
      },
      { id: "f0", label: t("hz.read.f0"), value: `${one(r.f0)} Hz` },
      {
        id: "inverse",
        label: t("hz.read.inverse"),
        value: `${(r.inverse * 1e6).toFixed(2)} × 10⁻⁶ s²`,
      },
      { id: "loudness", label: t("hz.read.loudness"), value: `${dbText(r.db)} dB` },
      { id: "match", label: t("hz.read.match"), value: sideText(r.side), status: true },
    ];
  },
  graphs: [
    {
      id: "loudness",
      name: t("hz.loud.name"),
      title: t("hz.loud.title"),
      xLabel: t("hz.loud.x"),
      yLabel: t("hz.loud.y"),
      xMin: FREQUENCY.min,
      xMax: FREQUENCY.max,
      yMax: 1.12,
      line: loudnessCurve,
      point: (s) => [s.frequency, readingsOf(s).loudness],
      curve: (s) => `${s.water} ${s.temperature}`,
      caption: () => t("hz.loud.caption"),
      label: (s) =>
        t("hz.loud.label", { x: one(s.frequency), y: readingsOf(s).loudness.toFixed(2) }),
    },
    {
      id: "note",
      name: t("hz.graph.name"),
      title: t("hz.graph.title"),
      xLabel: t("hz.graph.x"),
      yLabel: t("hz.graph.y"),
      xMax: 600,
      yMax: 500,
      line: noteCurve,
      point: (s) => [readingsOf(s).air * 1e6, readingsOf(s).f0],
      curve: (s) => String(s.temperature),
      caption: (s) => t("hz.graph.caption", { f: one(s.frequency) }),
      label: (s) =>
        t("hz.graph.label", { v: whole(readingsOf(s).air * 1e6), f: one(readingsOf(s).f0) }),
    },
  ],
  walk: FLASK_WALK,
  prompts: [
    {
      id: "sing",
      text: t("hz.try.sing"),
      found: (s) => readingsOf(s).side === 0,
      why: () => t("hz.try.sing.why", { q: String(FLASK.q) }),
    },
    {
      id: "again",
      text: t("hz.try.again"),
      found: (s, before) => readingsOf(s).side === 0 && sangBefore(s, before) !== undefined,
      why: (s, before) => {
        const was = readingsOf(sangBefore(s, before) ?? s);
        const now = readingsOf(s);
        return t("hz.try.again.why", {
          f0: whole(was.f0),
          v0: whole(was.air * 1e6),
          f: whole(now.f0),
          v: whole(now.air * 1e6),
        });
      },
    },
    {
      id: "double",
      text: t("hz.try.double"),
      found: (s, before) => {
        const f = readingsOf(s).f0;
        return before.some(
          (b) => b.temperature === s.temperature && Math.abs(f / readingsOf(b).f0 - 2) < 0.03,
        );
      },
      why: (s) => {
        const r = readingsOf(s);
        return t("hz.try.double.why", { v: whole(r.air * 1e6), f: one(r.f0) });
      },
    },
    {
      id: "warm",
      text: t("hz.try.warm"),
      found: (s, before) =>
        readingsOf(s).side === 0 &&
        before.some(
          (b) =>
            b.water === s.water && s.temperature - b.temperature >= 10 && readingsOf(b).side === 0,
        ),
      why: (s) =>
        t("hz.try.warm.why", {
          a: one(readingsOf({ ...s, temperature: s.temperature - 10 }).f0),
          b: one(readingsOf(s).f0),
        }),
    },
  ],
  why: t("hz.why"),
  timeNote: t("hz.time.note"),
  hint: t("hz.figure.hint"),
  readout: (s) => {
    const r = readingsOf(s);
    return r.side === 0
      ? t("hz.readout.on", { f: one(s.frequency), f0: one(r.f0) })
      : t("hz.readout.off", { f: one(s.frequency), db: dbText(r.db) });
  },
  encode: (s) => ({
    w: String(s.water),
    f: s.frequency.toFixed(1),
    t: String(s.temperature),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const w = num("w");
    const f = num("f");
    const temperature = num("t");
    return {
      water: w === undefined ? initial.water : snap(w, WATER),
      frequency: f === undefined ? initial.frequency : snap(f, FREQUENCY),
      temperature: temperature === undefined ? initial.temperature : snap(temperature, TEMPERATURE),
    };
  },
  same: (a, b) =>
    a.water === b.water && a.frequency === b.frequency && a.temperature === b.temperature,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function HelmholtzResonator() {
  return <SimulationScreen sim={HELMHOLTZ_RESONATOR} />;
}
