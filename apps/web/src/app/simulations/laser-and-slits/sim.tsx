"use client";

import { LaserFigure, ScreenInside } from "@pa/apparatus/laser-and-slits";
import type { HeldTone } from "@pa/audio";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  brightnessCurve,
  COUNTS,
  DISTANCE,
  fringeCurve,
  INITIAL,
  isBright,
  isDark,
  LASERS,
  lightOf,
  PROBE,
  readingsOf,
  SPACING,
  WAVELENGTH,
  type SlitsState,
} from "./model";
import { SLITS_WALK } from "./walk";

const percent = (level: number) => (level * 100).toFixed(0);
const signed = (mm: number) => mm.toFixed(1).replace("-", "−");
/** What the light meter hums, and for how long. */
const HUM = { hertz: 440, seconds: 10 };

const colourName = (nm: number) =>
  t(
    `ls.colour.${nm < 450 ? "violet" : nm < 495 ? "blue" : nm < 570 ? "green" : nm < 590 ? "yellow" : nm < 625 ? "orange" : "red"}` as MessageKey,
  );

/** The bench, with what its two buttons do. */
function Figure({ ctx }: { ctx: FigureContext<SlitsState> }) {
  const { state, set, actions, sounds, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const switches = actions.laser ?? 0;
  const switched = useRef(switches);
  useEffect(() => {
    if (switched.current === switches) return;
    switched.current = switches;
    const on = !latest.current.on;
    set({ ...latest.current, on });
    say(t(on ? "ls.said.on" : "ls.said.off"));
  }, [switches, set, say]);

  // "Listen to the light": the meter hums as loudly as the light is bright, while the probe moves.
  const tone = useRef<HeldTone | undefined>(undefined);
  const listens = actions.listen ?? 0;
  const heard = useRef(listens);
  useEffect(() => {
    if (heard.current === listens) return;
    heard.current = listens;
    const { level } = readingsOf(latest.current);
    say(t("ls.said.listen", { level: percent(level) }));
    if (!sounds) return;
    tone.current?.stop();
    tone.current = sounds.hold(HUM.hertz, 0.35, HUM.seconds);
    tone.current?.level(level);
  }, [listens, sounds, say]);
  useEffect(() => {
    tone.current?.level(readingsOf(state).level);
  }, [state]);
  useEffect(() => {
    if (!sounds) tone.current?.stop();
  }, [sounds]);

  return (
    <LaserFigure
      light={lightOf(state)}
      probe={state.probe * 1e-3}
      layers={{ beam: Boolean(ctx.layers.beam), labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("ls.figure.label")}
      valueText={t("ls.figure.value", { cm: state.distance })}
      onDistance={(m) => set({ ...latest.current, distance: snap(m * 100, DISTANCE) })}
      onSwitch={() => ctx.act("laser")}
    />
  );
}

const IN_WORDS = {
  title: [t("ls.in.title"), t("ls.in.titleShort")] as const,
  mm: [t("ls.in.mm"), t("ls.in.mmShort")] as const,
  probe: t("ls.in.probe"),
  probeValue: (y: string, level: string) =>
    t("ls.in.probeValue", { y: y.replace("-", "−"), level }),
  one: t("ls.in.one"),
  next: t("ls.in.next"),
  sum: t("ls.in.sum"),
  path: (waves: string, short: boolean) => t(short ? "ls.in.pathShort" : "ls.in.path", { waves }),
  alone: t("ls.in.alone"),
};

/** The stripes are at least a third wider than in a set-up before this one. */
const widened = (s: SlitsState, before: readonly SlitsState[]) => {
  const now = readingsOf(s).fringe;
  if (!s.on || now === undefined) return undefined;
  return before.findLast((b) => now >= 1.3 * (readingsOf(b).fringe ?? Number.POSITIVE_INFINITY));
};

export const LASER_AND_SLITS: Simulation<SlitsState> = {
  id: "laser-and-slits",
  name: t("ls.name"),
  subtitle: t("ls.on"),
  colour: "var(--pa-topic-light)",
  question: t("ls.question"),
  lead: t("ls.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("ls.time.slowed"),
  controls: [
    {
      kind: "number",
      id: "probe",
      label: t("ls.probe"),
      unit: t("ls.unit.mm"),
      unitName: t("ls.unit.mmName"),
      spec: PROBE,
      get: (s) => s.probe,
      set: (s, probe) => ({ ...s, probe: snap(probe, PROBE) }),
    },
    {
      kind: "choice",
      id: "count",
      label: t("ls.count"),
      options: COUNTS.map((n) => ({
        value: String(n),
        label: t(`ls.count.${n}` as MessageKey),
      })),
      get: (s) => String(s.count),
      set: (s, count) => ({ ...s, count: Number(count) }),
    },
    {
      kind: "number",
      id: "wavelength",
      label: t("ls.wavelength"),
      unit: t("ls.unit.nm"),
      unitName: t("ls.unit.nmName"),
      spec: WAVELENGTH,
      presets: { label: t("ls.lasers"), values: LASERS },
      note: (s) => colourName(s.wavelength),
      get: (s) => s.wavelength,
      set: (s, wavelength) => ({ ...s, wavelength: snap(wavelength, WAVELENGTH) }),
    },
    {
      kind: "number",
      id: "spacing",
      label: t("ls.spacing"),
      unit: t("ls.unit.mm"),
      unitName: t("ls.unit.mmName"),
      spec: SPACING,
      get: (s) => s.spacing,
      set: (s, spacing) => ({ ...s, spacing: snap(spacing, SPACING) }),
    },
    {
      kind: "number",
      id: "distance",
      label: t("ls.distance"),
      unit: t("ls.unit.cm"),
      unitName: t("ls.unit.cmName"),
      spec: DISTANCE,
      get: (s) => s.distance,
      set: (s, distance) => ({ ...s, distance: snap(distance, DISTANCE) }),
    },
  ],
  actions: [
    { id: "listen", label: t("ls.listen") },
    { id: "laser", label: t("ls.switch") },
  ],
  layers: [
    {
      id: "waves",
      label: t("ls.tool.waves"),
      on: false,
      tool: { icon: "waves", does: t("ls.tool.waves.does") },
    },
    { id: "beam", label: t("ls.layer.beam"), on: true },
    { id: "labels", label: t("ls.layer.labels"), on: false },
  ],
  legend: [
    { group: "laser", letter: "A", label: t("ls.part.laser") },
    { group: "slits", letter: "B", label: t("ls.part.slits") },
    { group: "screen", letter: "C", label: t("ls.part.screen") },
    { group: "meter", letter: "D", label: t("ls.part.meter") },
    { group: "rule", letter: "E", label: t("ls.part.rule") },
  ],
  watch: (s) => ({ value: percent(readingsOf(s).level), unit: t("ls.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      {
        id: "fringe",
        label: t("ls.read.fringe"),
        value: r.fringe === undefined ? t("ls.read.none") : `${r.fringe.toFixed(2)} mm`,
      },
      {
        id: "path",
        label: t("ls.read.path"),
        value: s.count > 1 ? `${r.path.toFixed(0)} nm` : t("ls.read.none"),
      },
      {
        id: "waves",
        label: t("ls.read.waves"),
        value: s.count > 1 ? r.waves.toFixed(2) : t("ls.read.none"),
      },
      { id: "envelope", label: t("ls.read.envelope"), value: `${r.envelope.toFixed(1)} mm` },
      { id: "level", label: t("ls.read.level"), value: `${percent(r.level)}%` },
      {
        id: "step",
        label: t("ls.read.step"),
        value: t(
          !s.on
            ? "ls.read.off"
            : s.count === 1
              ? "ls.read.single"
              : Math.abs(r.waves - Math.round(r.waves)) < 0.1
                ? "ls.read.in"
                : Math.abs(r.waves % 1) > 0.4 && Math.abs(r.waves % 1) < 0.6
                  ? "ls.read.out"
                  : "ls.read.between",
        ),
        status: true,
      },
    ];
  },
  graphs: [
    {
      id: "brightness",
      name: t("ls.graph.name"),
      title: t("ls.graph.title"),
      xLabel: t("ls.graph.x"),
      yLabel: t("ls.graph.y"),
      xMin: PROBE.min,
      xMax: PROBE.max,
      yMax: 1.05,
      line: brightnessCurve,
      point: (s) => [s.probe, readingsOf(s).level],
      curve: (s) => `${s.wavelength} ${s.count} ${s.spacing} ${s.distance} ${s.on}`,
      caption: () => t("ls.graph.caption"),
      label: (s) => t("ls.graph.label", { x: signed(s.probe), y: percent(readingsOf(s).level) }),
    },
    {
      id: "spacing",
      name: t("ls.apart.name"),
      title: t("ls.apart.title"),
      xLabel: t("ls.apart.x"),
      yLabel: t("ls.apart.y"),
      xMax: 100,
      yMax: 6.5,
      line: fringeCurve,
      point: (s) => [s.distance, readingsOf(s).fringe ?? 0],
      curve: (s) => `${s.wavelength} ${s.spacing} ${s.count === 1}`,
      caption: (s) => t(s.count === 1 ? "ls.apart.none" : "ls.apart.caption"),
      label: (s) =>
        s.count === 1
          ? t("ls.apart.none")
          : t("ls.apart.label", {
              x: s.distance,
              y: (readingsOf(s).fringe ?? 0).toFixed(2),
            }),
    },
  ],
  walk: SLITS_WALK,
  prompts: [
    {
      id: "dark",
      text: t("ls.try.dark"),
      found: isDark,
      why: (s) => t("ls.try.dark.why", { waves: readingsOf(s).waves.toFixed(1) }),
    },
    {
      id: "bright",
      text: t("ls.try.bright"),
      found: isBright,
      why: (s) => {
        const n = Math.round(readingsOf(s).waves);
        return t(n === 1 ? "ls.try.bright.why" : "ls.try.bright.whyMany", { n });
      },
    },
    {
      id: "wider",
      text: t("ls.try.wider"),
      found: (s, before) => widened(s, before) !== undefined,
      why: (s, before) =>
        t("ls.try.wider.why", {
          from: (readingsOf(widened(s, before) ?? s).fringe ?? 0).toFixed(2),
          to: (readingsOf(s).fringe ?? 0).toFixed(2),
        }),
    },
    {
      id: "one",
      text: t("ls.try.one"),
      found: (s) => s.on && s.count === 1,
      why: (s) => t("ls.try.one.why", { mm: readingsOf(s).envelope.toFixed(0) }),
    },
    {
      id: "five",
      text: t("ls.try.five"),
      found: (s) => s.on && s.count === 5,
      why: () => t("ls.try.five.why"),
    },
  ],
  why: t("ls.why"),
  timeNote: t("ls.time.slowed"),
  hint: t("ls.figure.hint"),
  readout: (s) =>
    s.on
      ? t("ls.readout", { y: signed(s.probe), level: percent(readingsOf(s).level) })
      : t("ls.readout.off"),
  encode: (s) => ({
    nm: String(s.wavelength),
    n: String(s.count),
    d: s.spacing.toFixed(2),
    cm: String(s.distance),
    y: s.probe.toFixed(1),
    on: s.on ? "1" : "0",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const [nm, n, d, cm, y] = ["nm", "n", "d", "cm", "y"].map(num);
    return {
      wavelength: nm === undefined ? initial.wavelength : snap(nm, WAVELENGTH),
      count: COUNTS.find((c) => c === n) ?? initial.count,
      spacing: d === undefined ? initial.spacing : snap(d, SPACING),
      distance: cm === undefined ? initial.distance : snap(cm, DISTANCE),
      probe: y === undefined ? initial.probe : snap(y, PROBE),
      on: p.get("on") !== "0",
    };
  },
  same: (a, b) =>
    a.wavelength === b.wavelength &&
    a.count === b.count &&
    a.spacing === b.spacing &&
    a.distance === b.distance &&
    a.probe === b.probe &&
    a.on === b.on,
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => (
    <ScreenInside
      light={lightOf(ctx.state)}
      probe={ctx.state.probe * 1e-3}
      half={PROBE.max * 1e-3}
      step={PROBE.step * 1e-3}
      waves={Boolean(ctx.layers.waves)}
      paused={ctx.paused}
      still={ctx.still}
      onProbe={(m) => ctx.set({ ...ctx.state, probe: snap(m * 1e3, PROBE) })}
      words={IN_WORDS}
    />
  ),
};

export function LaserAndSlits() {
  return <SimulationScreen sim={LASER_AND_SLITS} />;
}
