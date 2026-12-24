"use client";

import { SIREN_SETUP, SirenFigure } from "@pa/apparatus/moving-siren";
import type { HeldTone } from "@pa/audio";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/moving-siren";
import { useCallback, useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  ASIDE,
  endOf,
  heard,
  INITIAL,
  lineOf,
  loudness,
  PITCH,
  readingsOf,
  riseCurve,
  SOUND,
  SPEED,
  spanOf,
  waveLine,
  type SirenState,
} from "./model";
import { SIREN_WALK } from "./walk";

const hz = (v: number) => v.toFixed(0);
/** From ring to ring, m: so many waves of this length, m. */
const ring = (wave: number) => t("dp.figure.gap", { m: (wave * SIREN_SETUP.waves).toFixed(1) });
/** The siren's note, against the loudest the player gives, and the longest it is held, s. */
const [VOLUME, LONGEST] = [0.35, 600];

function Figure({ ctx }: { ctx: FigureContext<SirenState> }) {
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
    const quiet = () => {
      tone?.stop();
      tone = undefined;
    };
    const stop = clock.hear(() => {
      if (clock.mode !== "running") return quiet();
      const s = latest.current;
      const { pitch } = heard(s, clock.time);
      const left = (endOf(s) - clock.time) / rate;
      tone ??= sounds.hold(pitch, VOLUME, Math.min(LONGEST, left + 0.2));
      tone?.frequency(pitch);
      tone?.level(loudness(s, clock.time));
    });
    return () => {
      stop();
      quiet();
    };
  }, [clock, sounds, rate]);

  const r = readingsOf(state);
  return (
    <SirenFigure
      pitch={state.pitch}
      speed={state.speed}
      aside={state.aside}
      sound={SOUND}
      heard={(seconds) => heard(state, seconds).pitch}
      gaps={[ring(r.shorter), ring(r.longer)]}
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
      names={[t("dp.figure.siren"), t("dp.figure.microphone")]}
      words={[t("dp.figure.speed", { v: state.speed }), t("dp.figure.aside", { m: state.aside })]}
      limits={{ speed: [SPEED.min, SPEED.max], aside: [ASIDE.min, ASIDE.max] }}
      onSpeed={(v) => {
        const speed = snap(v, SPEED);
        if (speed !== latest.current.speed) set({ ...latest.current, speed });
      }}
      onAside={(m) => {
        const aside = snap(m, ASIDE);
        if (aside !== latest.current.aside) set({ ...latest.current, aside });
      }}
      onRelease={() => ctx.act("release")}
    />
  );
}

/** The same note, dropping by half as much or less. */
const smaller = (s: SirenState, before: readonly SirenState[]) =>
  before.findLast(
    (b) => b.pitch === s.pitch && b.speed > 0 && readingsOf(s).drop >= 2 * readingsOf(b).drop,
  );
/** The same siren, heard from close by. */
const nearer = (s: SirenState, before: readonly SirenState[]) =>
  before.findLast((b) => b.pitch === s.pitch && b.speed === s.speed && s.aside - b.aside >= 30);

export const MOVING_SIREN: Simulation<SirenState> = {
  id: "moving-siren",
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
      said: (s) => {
        const [first, last] = [lineOf(s, 0), lineOf(s, endOf(s))];
        return t("dp.said.end", { a: hz(first), b: hz(last), f: s.pitch });
      },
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
          const { ahead, behind } = readingsOf(s);
          const room = Math.max(20, (ahead - behind) * 0.1);
          return [Math.floor((behind - room) / 10) * 10, Math.ceil((ahead + room) / 10) * 10];
        },
        label: (s) =>
          t("dp.track.label", {
            a: hz(lineOf(s, 0)),
            b: hz(lineOf(s, Math.min(endOf(s), 20))),
            f: s.pitch,
          }),
      },
    ],
  },
  controls: [
    {
      kind: "number",
      id: "speed",
      label: t("dp.speed"),
      unit: t("dp.unit.v"),
      unitName: t("dp.unit.vName"),
      spec: SPEED,
      note: (s) => t("dp.speed.note", { kmh: (s.speed * 3.6).toFixed(0) }),
      get: (s) => s.speed,
      set: (s, speed) => ({ ...s, speed: snap(speed, SPEED) }),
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
      get: (s) => s.aside,
      set: (s, aside) => ({ ...s, aside: snap(aside, ASIDE) }),
    },
  ],
  actions: [],
  layers: [
    {
      id: "waves",
      label: t("dp.tool.waves"),
      on: true,
      tool: { icon: "waves", does: t("dp.tool.waves.does", { n: SIREN_SETUP.waves }) },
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
  watch: (s) => ({ value: hz(readingsOf(s).drop), unit: t("dp.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "ahead", label: t("dp.read.ahead"), value: `${r.ahead.toFixed(1)} Hz` },
      { id: "behind", label: t("dp.read.behind"), value: `${r.behind.toFixed(1)} Hz` },
      { id: "shorter", label: t("dp.read.shorter"), value: `${(r.shorter * 100).toFixed(1)} cm` },
      { id: "longer", label: t("dp.read.longer"), value: `${(r.longer * 100).toFixed(1)} cm` },
      { id: "sound", label: t("dp.read.sound"), value: `${SOUND.toFixed(0)} m/s` },
      { id: "share", label: t("dp.read.share"), value: `${(r.share * 100).toFixed(1)}%` },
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
      yMax: 90,
      line: waveLine,
      point: (s) => [s.speed, readingsOf(s).shorter * 100],
      curve: (s) => String(s.pitch),
      caption: () => t("dp.wave.caption"),
      label: (s) => t("dp.wave.label", { x: s.speed, y: (readingsOf(s).shorter * 100).toFixed(1) }),
    },
    {
      id: "rise",
      name: t("dp.rise.name"),
      title: t("dp.rise.title"),
      xLabel: t("dp.wave.x"),
      yLabel: t("dp.rise.y"),
      xMax: 350,
      yMax: 8,
      line: riseCurve,
      point: (s) => [s.speed, readingsOf(s).ahead / s.pitch],
      curve: () => "",
      caption: () => t("dp.rise.caption"),
      label: (s) =>
        t("dp.rise.label", { x: s.speed, y: (readingsOf(s).ahead / s.pitch).toFixed(2) }),
    },
  ],
  walk: SIREN_WALK,
  prompts: [
    {
      id: "faster",
      text: t("dp.try.faster"),
      found: (s, before) => smaller(s, before) !== undefined,
      why: (s, before) => {
        const b = smaller(s, before) ?? s;
        return t("dp.try.faster.why", {
          v0: b.speed,
          v1: s.speed,
          d0: hz(readingsOf(b).drop),
          d1: hz(readingsOf(s).drop),
        });
      },
    },
    {
      id: "aside",
      text: t("dp.try.aside"),
      found: (s, before) => nearer(s, before) !== undefined,
      why: (s, before) =>
        t("dp.try.aside.why", { m0: (nearer(s, before) ?? s).aside, m1: s.aside }),
    },
    {
      id: "octave",
      text: t("dp.try.octave"),
      found: (s) => Math.abs(readingsOf(s).ahead / readingsOf(s).behind - 2) <= 0.03,
      why: (s) =>
        t("dp.try.octave.why", {
          v: s.speed,
          a: hz(readingsOf(s).ahead),
          b: hz(readingsOf(s).behind),
        }),
    },
    {
      id: "double",
      text: t("dp.try.double"),
      found: (s) => Math.abs(readingsOf(s).ahead / s.pitch - 2) <= 0.03,
      why: (s) =>
        t("dp.try.double.why", {
          v: s.speed,
          share: (readingsOf(s).share * 100).toFixed(0),
          behind: (readingsOf(s).behind / s.pitch).toFixed(2),
        }),
    },
  ],
  why: t("dp.why"),
  timeNote: "",
  hint: t("dp.figure.hint"),
  readout: (s) => t("dp.readout", { f: s.pitch, v: s.speed, m: s.aside }),
  encode: (s) => ({ v: String(s.speed), f: String(s.pitch), d: String(s.aside) }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: Parameters<typeof snap>[1], or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    return {
      speed: num("v", SPEED, initial.speed),
      pitch: num("f", PITCH, initial.pitch),
      aside: num("d", ASIDE, initial.aside),
    };
  },
  same: (a, b) => a.speed === b.speed && a.pitch === b.pitch && a.aside === b.aside,
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function MovingSiren() {
  return <SimulationScreen sim={MOVING_SIREN} />;
}
