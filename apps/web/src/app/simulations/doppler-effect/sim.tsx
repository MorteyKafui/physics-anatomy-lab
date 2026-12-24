"use client";

import {
  BOOM_LASTS,
  DOPPLER_SETUP,
  DopplerFigure,
  type DopplerHandle,
} from "@pa/apparatus/doppler-effect";
import type { HeldTone } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { fasterThanSound, meterOf } from "./faster";
import { happensOf } from "./happens";
import {
  ASIDE,
  boomOf,
  bothHeard,
  coneOf,
  endOf,
  EVERY_CASE,
  facesOf,
  FASTER,
  goesPast,
  heard,
  INITIAL,
  lineOf,
  loudness,
  micMoves,
  PITCH,
  readingsOf,
  ridersOf,
  riseCurve,
  risePoint,
  sidesOf,
  sirenMoves,
  SOUND,
  SPEED,
  spanOf,
  waveLine,
  wavePoint,
  type Case,
  type DopplerState,
} from "./model";
import { DOPPLER_PUZZLES } from "./puzzles";
import { DOPPLER_WALK } from "./walk";

const hz = (v: number) => v.toFixed(0);
/** From ring to ring, m: so many waves of this length, m. */
const ring = (wave: number | undefined) =>
  wave === undefined ? "" : t("dp.figure.gap", { m: (wave * DOPPLER_SETUP.waves).toFixed(1) });
/** The siren's note, against the loudest the player gives, and the longest it is held, s. */
const [VOLUME, LONGEST] = [0.35, 600];
/** The boom: a deep thump, not a note. It is the piled-up waves', so no pitch of the siren's is in it. */
const THUMP = [
  { frequency: 46, gain: 1, decay: 0.16 },
  { frequency: 71, gain: 0.8, decay: 0.1 },
  { frequency: 113, gain: 0.6, decay: 0.05 },
  { frequency: 187, gain: 0.4, decay: 0.02 },
];
/** The highest note played, Hz: the one heard backwards starts beyond all hearing. */
const HIGHEST = 9000;

function Figure({ ctx }: { ctx: FigureContext<DopplerState> }) {
  const { state, set, clock, sounds, rate } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);

  // While it runs, what the microphone hears is played: its pitch, and louder the nearer it is.
  useEffect(() => {
    if (!sounds) return;
    let tone: HeldTone | undefined;
    let back: HeldTone | undefined;
    let thumped = false;
    const quiet = () => {
      tone?.stop();
      back?.stop();
      tone = back = undefined;
      thumped = false;
    };
    const stop = clock.hear(() => {
      if (clock.mode !== "running") return quiet();
      const s = latest.current;
      const left = (endOf(s) - clock.time) / rate;
      if (s.which === "faster") {
        // Not a sound until the cone comes by; then the boom, and two notes at once.
        const both = bothHeard(s, clock.time);
        if (!both) return;
        const since = clock.time - boomOf(s).time;
        if (!thumped && since < BOOM_LASTS) sounds.play(THUMP, 0.9);
        thumped = true;
        if (since < BOOM_LASTS) return;
        const [after, before] = both;
        const pitch = Math.min(HIGHEST, before.pitch);
        const holds = Math.min(LONGEST, left + 0.2);
        tone ??= sounds.hold(after.pitch, VOLUME / 2, holds);
        back ??= sounds.hold(pitch, VOLUME / 4, holds);
        tone?.frequency(after.pitch);
        back?.frequency(pitch);
        tone?.level(Math.min(1, 15 / after.distance));
        back?.level(Math.min(1, 15 / before.distance));
        return;
      }
      const { pitch } = heard(s, clock.time);
      tone ??= sounds.hold(pitch, VOLUME, Math.min(LONGEST, left + 0.2));
      tone?.frequency(pitch);
      tone?.level(loudness(s, clock.time));
    });
    return () => {
      stop();
      quiet();
    };
  }, [clock, sounds, rate]);

  const riders = useMemo(() => ridersOf(state), [state]);
  const fast = state.which === "faster";
  const sides = sidesOf(state);
  const speed = (
    id: "siren" | "microphone",
    value: number,
    spec: { min: number; max: number } = SPEED,
  ): DopplerHandle => ({
    id,
    name: t(`dp.figure.${id}`),
    words: t("dp.figure.speed", { v: value }),
    value,
    limits: [spec.min, spec.max],
  });
  const handles: DopplerHandle[] = [];
  if (fast) handles.push(speed("siren", state.faster, FASTER));
  else if (sirenMoves(state)) handles.push(speed("siren", state.siren));
  if (micMoves(state)) handles.push(speed("microphone", state.mic));
  if (goesPast(state))
    handles.push({
      id: "aside",
      name: t("dp.figure.place"),
      words: t("dp.figure.aside", { m: state.aside }),
      value: state.aside,
      limits: [ASIDE.min, ASIDE.max],
    });
  return (
    <DopplerFigure
      pitch={state.pitch}
      siren={riders.siren}
      faces={facesOf(state)}
      microphone={riders.mic}
      aside={riders.aside}
      sound={SOUND}
      heard={(seconds) =>
        fast ? meterOf(state, seconds) : `${hz(heard(state, seconds).pitch)} Hz`
      }
      {...(fast && {
        cone: {
          angle: coneOf(state).angle,
          words: `${coneOf(state).degrees.toFixed(1)}°`,
          boom: boomOf(state).time,
        },
      })}
      gaps={[ring(sides[0]), ring(sides[1])]}
      time={time}
      hear={hear}
      layers={{
        waves: Boolean(ctx.layers.waves),
        gaps: Boolean(ctx.layers.gaps),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("dp.figure.label")}
      handles={state.trap ? [] : handles}
      onHandle={(id, value) => {
        const was = latest.current;
        const next =
          id === "aside"
            ? { ...was, aside: snap(value, ASIDE) }
            : id === "siren"
              ? was.which === "faster"
                ? { ...was, faster: snap(value, FASTER) }
                : { ...was, siren: snap(value, SPEED) }
              : { ...was, mic: snap(value, SPEED) };
        if (!same(was, next)) set(next);
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

const same = (a: DopplerState, b: DopplerState) =>
  a.which === b.which &&
  a.pitch === b.pitch &&
  a.siren === b.siren &&
  a.mic === b.mic &&
  a.faster === b.faster &&
  a.aside === b.aside;

/** The other way about: the siren came at this speed before, and now the microphone does, or back. */
const swapped = (s: DopplerState, before: readonly DopplerState[]) =>
  before.findLast(
    (b) =>
      b.pitch === s.pitch &&
      ((s.which === "mic-to" && b.which === "siren-to" && s.mic >= 100 && b.siren === s.mic) ||
        (s.which === "siren-to" && b.which === "mic-to" && s.siren >= 100 && b.mic === s.siren)),
  );
/** Heard, against its own: "67 Hz higher than its own". */
const against = (s: DopplerState) => {
  const by = Math.round(readingsOf(s).heard) - s.pitch;
  return by === 0
    ? t("dp.against.same")
    : t(by > 0 ? "dp.against.higher" : "dp.against.lower", { by: Math.abs(by) });
};

/** The siren goes away from the microphone, so its waves reach it longer. */
const waveUp = (s: DopplerState) => sirenMoves(s) && waveLine(s)[1]![1] > waveLine(s)[0]![1];

const SLOWER: Simulation<DopplerState> = {
  id: "doppler-effect",
  name: t("dp.name"),
  subtitle: t("dp.on"),
  colour: "var(--pa-topic-waves)",
  question: t("dp.question"),
  lead: t("dp.lead"),
  initial: INITIAL,
  rate: 1,
  run: {
    release: t("dp.release"),
    hold: t("dp.hold"),
    said: t("dp.said.release"),
    ends: {
      at: endOf,
      said: (s) =>
        s.which === "past"
          ? t("dp.said.past", { a: hz(lineOf(s, 0)), b: hz(lineOf(s, endOf(s))), f: s.pitch })
          : t("dp.said.end", { a: hz(readingsOf(s).heard), by: against(s) }),
    },
    step: 0.02,
    span: spanOf,
    tracks: [
      {
        id: "heard",
        name: t("dp.track.name"),
        title: t("dp.track.title"),
        yLabel: t("dp.track.y"),
        lines: [
          { name: t("dp.track.heard"), at: lineOf },
          {
            name: t("dp.track.own"),
            at: (s, time) => (Number.isNaN(lineOf(s, time)) ? Number.NaN : s.pitch),
          },
        ],
        range: (s) => {
          const r = readingsOf(s);
          const all = [s.pitch, r.heard, s.which === "past" ? r.gone : s.pitch];
          const [low, high] = [Math.min(...all), Math.max(...all)];
          const room = Math.max(20, (high - low) * 0.15);
          return [Math.floor((low - room) / 10) * 10, Math.ceil((high + room) / 10) * 10];
        },
        label: (s) =>
          s.which === "past"
            ? t("dp.track.label", {
                a: hz(lineOf(s, 0)),
                b: hz(lineOf(s, Math.min(endOf(s), 20))),
                f: s.pitch,
              })
            : t("dp.track.steady", { a: hz(readingsOf(s).heard), f: s.pitch }),
      },
    ],
  },
  controls: [
    {
      kind: "choice",
      id: "case",
      label: t("dp.case"),
      long: true,
      options: EVERY_CASE.map((c) => ({ value: c, label: t(`dp.case.${c}`) })),
      get: (s) => s.which,
      set: (s, which) => ({ ...s, which: which as Case }),
    },
    {
      kind: "number",
      id: "siren",
      label: t("dp.siren"),
      unit: t("dp.unit.v"),
      unitName: t("dp.unit.vName"),
      spec: SPEED,
      note: (s) =>
        sirenMoves(s) ? t("dp.speed.note", { kmh: (s.siren * 3.6).toFixed(0) }) : t("dp.still"),
      get: (s) => s.siren,
      set: (s, v) => ({ ...s, siren: snap(v, SPEED) }),
    },
    {
      kind: "number",
      id: "mic",
      label: t("dp.mic"),
      unit: t("dp.unit.v"),
      unitName: t("dp.unit.vName"),
      spec: SPEED,
      note: (s) =>
        micMoves(s) ? t("dp.speed.note", { kmh: (s.mic * 3.6).toFixed(0) }) : t("dp.still"),
      get: (s) => s.mic,
      set: (s, v) => ({ ...s, mic: snap(v, SPEED) }),
    },
    {
      kind: "number",
      id: "pitch",
      label: t("dp.pitch"),
      unit: "Hz",
      unitName: t("dp.unit.hzName"),
      spec: PITCH,
      get: (s) => s.pitch,
      set: (s, pitch) => ({ ...s, pitch: snap(pitch, PITCH) }),
    },
    {
      kind: "number",
      id: "aside",
      label: t("dp.aside"),
      unit: t("dp.unit.m"),
      unitName: t("dp.unit.mName"),
      spec: ASIDE,
      note: (s) => t(s.which === "past" ? "dp.aside.past" : "dp.aside.on"),
      get: (s) => s.aside,
      set: (s, aside) => ({ ...s, aside: snap(aside, ASIDE) }),
    },
  ],
  puzzles: DOPPLER_PUZZLES,
  actions: [],
  layers: [
    {
      id: "waves",
      label: t("dp.tool.waves"),
      on: true,
      tool: { icon: "waves", does: t("dp.tool.waves.does", { n: DOPPLER_SETUP.waves }) },
    },
    {
      id: "gaps",
      label: t("dp.tool.gaps"),
      on: false,
      tool: { icon: "ruler", does: t("dp.tool.gaps.does") },
    },
    { id: "labels", label: t("dp.layer.labels"), on: false },
  ],
  legend: [
    { group: "siren", letter: "A", label: t("dp.part.siren") },
    { group: "track", letter: "B", label: t("dp.part.track") },
    { group: "microphone", letter: "C", label: t("dp.part.microphone") },
    { group: "meter", letter: "D", label: t("dp.part.meter") },
  ],
  watch: (s) => {
    const r = readingsOf(s);
    return s.which === "past"
      ? { value: hz(r.heard - r.gone), unit: t("dp.watch.past") }
      : { value: hz(r.heard), unit: t("dp.watch.heard", { by: against(s) }) };
  },
  readings: (s) => {
    const r = readingsOf(s);
    const past = s.which === "past";
    return [
      { id: "own", label: t("dp.read.own"), value: `${s.pitch} Hz` },
      {
        id: "heard",
        label: t(past ? "dp.read.coming" : "dp.read.heard"),
        value: `${r.heard.toFixed(1)} Hz`,
      },
      ...(past ? [{ id: "gone", label: t("dp.read.gone"), value: `${r.gone.toFixed(1)} Hz` }] : []),
      { id: "still", label: t("dp.read.still"), value: `${(r.own * 100).toFixed(1)} cm` },
      { id: "wave", label: t("dp.read.wave"), value: `${(r.wave * 100).toFixed(1)} cm` },
      { id: "sound", label: t("dp.read.sound"), value: `${SOUND.toFixed(1)} m/s` },
      { id: "meet", label: t("dp.read.meet"), value: `${r.meet.toFixed(1)} m/s` },
    ];
  },
  graphs: [
    {
      id: "wave",
      name: t("dp.wave.name"),
      title: t("dp.wave.title"),
      xLabel: t("dp.wave.x"),
      yLabel: t("dp.wave.y"),
      xMax: 350,
      yMax: 175,
      line: waveLine,
      point: wavePoint,
      curve: (s) => `${s.pitch} ${sirenMoves(s)} ${waveUp(s)}`,
      caption: (s) =>
        t(!sirenMoves(s) ? "dp.wave.flat" : waveUp(s) ? "dp.wave.up" : "dp.wave.down"),
      label: (s) => t("dp.wave.label", { x: wavePoint(s)[0], y: wavePoint(s)[1].toFixed(1) }),
    },
    {
      id: "rise",
      name: t("dp.rise.name"),
      title: t("dp.rise.title"),
      xLabel: t("dp.rise.x"),
      yLabel: t("dp.rise.y"),
      xMax: 310,
      yMax: 4,
      line: riseCurve,
      point: risePoint,
      curve: (s) => `${s.which} ${micMoves(s) ? s.mic : ""}`,
      caption: (s) =>
        t(!sirenMoves(s) ? "dp.rise.straight" : waveUp(s) ? "dp.rise.falls" : "dp.rise.climbs"),
      label: (s) => t("dp.rise.label", { x: risePoint(s)[0], y: risePoint(s)[1].toFixed(2) }),
    },
  ],
  happens: happensOf,
  walk: DOPPLER_WALK,
  prompts: [
    {
      id: "octave",
      text: t("dp.try.octave"),
      found: (s) => {
        const r = readingsOf(s);
        return s.which === "past" && Math.abs(r.heard / r.gone - 2) <= 0.03;
      },
      why: (s) =>
        t("dp.try.octave.why", {
          v: s.siren,
          a: hz(readingsOf(s).heard),
          b: hz(readingsOf(s).gone),
        }),
    },
    {
      id: "both",
      text: t("dp.try.both"),
      found: (s) => s.which === "both-to" && s.siren > 0 && s.mic > 0,
      why: (s) => t("dp.try.both.why", { a: hz(readingsOf(s).heard) }),
    },
    {
      id: "swap",
      text: t("dp.try.swap"),
      found: (s, before) => swapped(s, before) !== undefined,
      why: (s, before) => {
        const [one, two] = [s, swapped(s, before) ?? s].map(readingsOf) as [
          ReturnType<typeof readingsOf>,
          ReturnType<typeof readingsOf>,
        ];
        const siren = s.which === "siren-to" ? one : two;
        const mic = s.which === "siren-to" ? two : one;
        return t("dp.try.swap.why", { siren: hz(siren.heard), mic: hz(mic.heard) });
      },
    },
    {
      id: "same",
      text: t("dp.try.same"),
      found: (s) => s.which === "chase" && s.siren > 0 && s.siren === s.mic,
      why: (s) => t("dp.try.same.why", { v: s.siren, f: s.pitch }),
    },
  ],
  why: t("dp.why"),
  timeNote: "",
  hint: (s) => t(s.trap ? "dp.figure.hint.trap" : "dp.figure.hint"),
  readout: (s) =>
    s.which === "past"
      ? t("dp.readout.past", { v: s.siren, a: hz(readingsOf(s).heard), b: hz(readingsOf(s).gone) })
      : t("dp.readout", { f: s.pitch, a: hz(readingsOf(s).heard) }),
  encode: (s) => ({
    case: s.which,
    f: String(s.pitch),
    vs: String(s.siren),
    vo: String(s.mic),
    vf: String(s.faster),
    d: String(s.aside),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: Parameters<typeof snap>[1], or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    return {
      which: EVERY_CASE.find((c) => c === p.get("case")) ?? initial.which,
      pitch: num("f", PITCH, initial.pitch),
      siren: num("vs", SPEED, initial.siren),
      mic: num("vo", SPEED, initial.mic),
      faster: num("vf", FASTER, initial.faster),
      aside: num("d", ASIDE, initial.aside),
    };
  },
  same,
  figure: (ctx) => <Figure ctx={ctx} />,
};

/** Faster than sound it is another matter: other controls, graphs and things to find. */
const FAST = fasterThanSound(SLOWER);
export const DOPPLER_EFFECT: Simulation<DopplerState> = {
  ...SLOWER,
  forms: { all: [SLOWER, FAST], of: (s) => (s.which === "faster" ? FAST : SLOWER) },
};

export function DopplerEffect() {
  return <SimulationScreen sim={DOPPLER_EFFECT} />;
}
