"use client";

import { SONOMETER_SETUP, SonometerFigure } from "@pa/apparatus/sonometer";
import { forkPartials, pluckPartials, type HeldTone, type Ringing } from "@pa/audio";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";
import { sonometerWireById } from "@pa/physics";
import { useEffect, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { Control, FigureContext, Simulation } from "../_screen/types";
import { FORK_CASES, happensOf, VIBRATOR_CASES } from "./cases";
import {
  answer,
  answerCurve,
  driveOf,
  f1With,
  FORK,
  FORKS,
  HARMONICS,
  HERTZ,
  INITIAL,
  INITIAL_VIBRATOR,
  LENGTH,
  LOAD,
  mixtureCurve,
  mixtureOf,
  noteCurve,
  PLUCK,
  readingsOf,
  SAME_NOTE,
  WIRES,
  type Shaker,
  type StringState,
} from "./model";
import { STRING_PUZZLES } from "./puzzles";
import { STRING_WALK } from "./walk";

const one = (v: number) => v.toFixed(1);
/** How long the generator's note is heard for, s: after that it is only seen. */
const HEARD = 20;
/** A word of the vibrator's own where it has one, else the fork's. */
const word = (shaker: Shaker, key: string, values?: Record<string, string | number>) => {
  const own = `vs.vb.${key}`;
  return t((shaker === "vibrator" && hasMessage(own) ? own : `vs.${key}`) as MessageKey, values);
};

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
    const at = stateRef.current.pluck / 100;
    return afterPaint(() => sounds.play(pluckPartials(f1, SONOMETER_SETUP.q, at), 0.5));
  }, [plucks, sounds, say]);

  // The generator is switched on or off, and heard for a while: louder where the wire answers.
  const vibrator = state.shaker === "vibrator";
  const tone = useRef<HeldTone | undefined>(undefined);
  const switches = actions.switch ?? 0;
  const switched = useRef(switches);
  useEffect(() => {
    if (switched.current === switches) return;
    switched.current = switches;
    const s = { ...stateRef.current, on: !stateRef.current.on };
    set(s);
    say(t(s.on ? "vs.vb.said.on" : "vs.vb.said.off", { f: one(s.hertz) }));
    tone.current?.stop();
    if (s.on && sounds)
      return afterPaint(() => {
        tone.current = sounds.hold(s.hertz, 0.3, HEARD);
        tone.current?.level(0.15 + 0.85 * answer(s));
      });
  }, [switches, sounds, set, say]);
  useEffect(() => {
    if (!vibrator || !state.on || !sounds) {
      tone.current?.stop();
      return;
    }
    tone.current?.frequency(state.hertz);
    tone.current?.level(0.15 + 0.85 * answer(state));
  }, [state, vibrator, sounds]);

  return (
    <SonometerFigure
      mu={r.mu}
      load={state.load}
      length={state.length / 100}
      fork={state.fork}
      vibrator={vibrator ? { hertz: state.hertz, on: state.on } : undefined}
      pluckAt={state.pluck / 100}
      plectrum={!vibrator}
      can={Boolean(state.can)}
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
      label={word(state.shaker, "figure.label", { l: one(state.length) })}
      onLength={(l) => set({ ...stateRef.current, length: snap(l * 100, LENGTH) })}
      onStrike={() => ctx.act(vibrator ? "switch" : "strike")}
      onRider={(thrown) => {
        // A strike reseats the rider and says so, so the last strike's news never lingers; at
        // resonance the rider is thrown a moment later and that is said instead.
        const s = stateRef.current;
        const vars = {
          l: one(s.length),
          f: s.shaker === "vibrator" ? one(s.hertz) : forkLabel(s.fork),
        };
        say(word(s.shaker, thrown ? "said.thrown" : "said.struck", vars));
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
    (b) =>
      b.shaker === "fork" &&
      b.wire === s.wire &&
      b.load === s.load &&
      Math.abs(b.length / s.length - 2) < 0.03,
  );

const shaker: Control<StringState> = {
  kind: "choice",
  id: "shaker",
  label: t("vs.shaker"),
  options: [
    { value: "fork", label: t("vs.shaker.fork") },
    { value: "vibrator", label: t("vs.shaker.vibrator") },
  ],
  get: (s) => s.shaker,
  set: (s, value) => ({ ...s, shaker: value as Shaker }),
};
const [load, length, wire, fork]: readonly Control<StringState>[] = [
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
];
const pluck: Control<StringState> = {
  kind: "number",
  id: "pluckAt",
  label: t("vs.pluckAt"),
  unit: "%",
  unitName: t("vs.unit.percent"),
  spec: PLUCK,
  note: (s) => t("vs.pluckAt.note", { cm: one((s.pluck / 100) * s.length) }),
  get: (s) => s.pluck,
  set: (s, value) => ({ ...s, pluck: snap(value, PLUCK) }),
};
const hertz: Control<StringState> = {
  kind: "number",
  id: "hertz",
  label: t("vs.vb.hertz"),
  unit: t("vs.unit.hz"),
  unitName: t("vs.unit.hzName"),
  spec: HERTZ,
  get: (s) => s.hertz,
  set: (s, value) => ({ ...s, hertz: snap(value, HERTZ) }),
};
const CONTROLS: Readonly<Record<Shaker, readonly Control<StringState>[]>> = {
  fork: [load!, length!, wire!, shaker, fork!, pluck],
  vibrator: [hertz, shaker, load!, length!, wire!],
};

/** In n loops, with the generator on. */
const ringing = (s: StringState) => (s.on ? readingsOf(s).resonance : 0);
const PROMPTS: Readonly<Record<Shaker, Simulation<StringState>["prompts"]>> = {
  fork: [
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
            b.shaker === "fork" &&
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
  vibrator: [
    {
      id: "one",
      text: t("vs.vb.try.one"),
      found: (s) => ringing(s) === 1,
      why: (s) => t("vs.vb.try.one.why", { f: one(s.hertz) }),
    },
    {
      id: "three",
      text: t("vs.vb.try.three"),
      found: (s) => ringing(s) === 3,
      why: (s) => t("vs.vb.try.three.why", { f: one(s.hertz), f1: one(readingsOf(s).f1) }),
    },
    {
      id: "six",
      text: t("vs.vb.try.six"),
      found: (s) => ringing(s) >= 6,
      why: (s) =>
        t("vs.vb.try.six.why", {
          n: ringing(s),
          f: s.hertz.toFixed(0),
          cm: one(s.length / ringing(s)),
        }),
    },
  ],
};
const GRAPHS: Simulation<StringState>["graphs"] = [
  {
    id: "length",
    name: t("vs.note.name"),
    title: t("vs.note.title"),
    xLabel: t("vs.note.x"),
    yLabel: t("vs.note.y"),
    xMin: 10,
    xMax: 90,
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
];
const MIXTURE: Simulation<StringState>["graphs"][0] = {
  id: "mixture",
  name: t("vs.mixture.name"),
  title: t("vs.mixture.title"),
  xLabel: t("vs.mixture.x"),
  yLabel: t("vs.mixture.y"),
  xMax: HARMONICS + 0.5,
  xTicks: 11,
  yMax: 1.05,
  line: mixtureCurve,
  // The first harmonic is always the largest: the note that is heard.
  point: () => [1, 1],
  curve: (s) => String(s.pluck),
  caption: () => t("vs.mixture.caption"),
  label: (s) =>
    t("vs.mixture.label", {
      at: s.pluck,
      shares: mixtureOf(s)
        .slice(0, 5)
        .map((v) => `${(v * 100).toFixed(0)}%`)
        .join(", "),
    }),
};
const RESPONSE: Simulation<StringState>["graphs"][0] = {
  id: "response",
  name: t("vs.vb.response.name"),
  title: t("vs.vb.response.title"),
  xLabel: t("vs.vb.response.x"),
  yLabel: t("vs.vb.response.y"),
  xMax: HERTZ.max,
  yMax: 1.05,
  line: answerCurve,
  point: (s) => [s.hertz, answer(s)],
  curve: (s) => `${s.wire} ${s.load} ${s.length}`,
  caption: () => t("vs.vb.response.caption"),
  label: (s) => t("vs.vb.response.label", { f: one(s.hertz), share: (answer(s) * 100).toFixed(0) }),
};

/** The screen for each: the same sonometer, shaken by a fork or by a vibrator. */
function screenOf(form: Shaker): Simulation<StringState> {
  const w = (key: string, values?: Record<string, string | number>) => word(form, key, values);
  const vibrator = form === "vibrator";
  return {
    id: "vibrating-string",
    name: t("vs.name"),
    subtitle: w("on"),
    colour: "var(--pa-topic-waves)",
    question: w("question"),
    lead: w("lead"),
    initial: vibrator ? INITIAL_VIBRATOR : INITIAL,
    rate: 0.001,
    controls: CONTROLS[form],
    cases: vibrator ? VIBRATOR_CASES : FORK_CASES,
    happens: happensOf,
    puzzles: STRING_PUZZLES,
    actions: vibrator
      ? [{ id: "switch", label: t("vs.vb.switch") }]
      : [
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
      { group: "fork", letter: "H", label: w("part.fork") },
      { group: "scale", letter: "I", label: t("vs.part.scale") },
    ],
    watch: (s) =>
      vibrator
        ? ringing(s)
          ? {
              value: String(ringing(s)),
              unit: t(ringing(s) === 1 ? "vs.vb.watch.one" : "vs.vb.watch"),
            }
          : { value: "–", unit: t("vs.vb.watch.none") }
        : { value: readingsOf(s).f1.toFixed(0), unit: t("vs.watch") },
    readings: (s) => {
      const r = readingsOf(s);
      return [
        { id: "tension", label: t("vs.read.tension"), value: `${one(r.tension)} N` },
        { id: "speed", label: t("vs.read.speed"), value: `${one(r.speed)} m/s` },
        { id: "f1", label: t("vs.read.f1"), value: `${one(r.f1)} Hz` },
        { id: "lambda", label: t("vs.read.lambda"), value: `${r.lambda.toFixed(3)} m` },
        { id: "match", label: w("read.match"), value: resonanceText(r.resonance), status: true },
      ];
    },
    graphs: vibrator ? [RESPONSE, GRAPHS[0]] : [...GRAPHS, MIXTURE],
    walk: STRING_WALK,
    prompts: PROMPTS[form],
    why: w("why"),
    timeNote: t("vs.time.note"),
    hint: w("figure.hint"),
    readout: (s) => {
      const r = readingsOf(s);
      const l = one(s.length);
      if (vibrator && !s.on) return t("vs.vb.readout.off", { l });
      return r.resonance
        ? w("readout.resonance", { l, n: r.resonance, f: one(driveOf(s)) })
        : w("readout.fork", { l, f: vibrator ? one(s.hertz) : forkLabel(s.fork) });
    },
    encode: (s) => ({
      load: s.load.toFixed(1),
      l: s.length.toFixed(1),
      wire: s.wire,
      ...(s.shaker === "vibrator"
        ? { by: "vibrator", hz: s.hertz.toFixed(1), on: s.on ? "1" : "0" }
        : { fork: String(s.fork), at: String(s.pluck) }),
    }),
    decode: (query, initial) => {
      const p = new URLSearchParams(query);
      const num = (key: string, spec: NumberSpec, otherwise: number) => {
        const raw = p.get(key);
        const v = raw === null ? Number.NaN : Number(raw);
        return Number.isFinite(v) ? snap(v, spec) : otherwise;
      };
      const by = p.get("by");
      const wire = p.get("wire");
      return {
        shaker: by === "vibrator" || by === "fork" ? by : initial.shaker,
        load: num("load", LOAD, initial.load),
        length: num("l", LENGTH, initial.length),
        wire: wire && WIRES.some((w) => w.id === wire) ? wire : initial.wire,
        fork: num("fork", FORK, initial.fork),
        hertz: num("hz", HERTZ, initial.hertz),
        on: p.get("on") !== "0",
        pluck: num("at", PLUCK, initial.pluck),
      };
    },
    same: (a, b) =>
      a.shaker === b.shaker &&
      a.load === b.load &&
      a.length === b.length &&
      a.wire === b.wire &&
      a.fork === b.fork &&
      a.hertz === b.hertz &&
      a.on === b.on &&
      a.pluck === b.pluck,
    figure: (ctx) => <Figure ctx={ctx} />,
  };
}

const FORMS = { fork: screenOf("fork"), vibrator: screenOf("vibrator") };
export const VIBRATING_STRING: Simulation<StringState> = {
  ...FORMS.fork,
  forms: { all: [FORMS.fork, FORMS.vibrator], of: (s) => FORMS[s.shaker] },
};

export function VibratingString() {
  return <SimulationScreen sim={VIBRATING_STRING} />;
}
