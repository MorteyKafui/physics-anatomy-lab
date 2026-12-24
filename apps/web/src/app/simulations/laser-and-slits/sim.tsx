"use client";

import { LaserFigure, ScreenInside } from "@pa/apparatus/laser-and-slits";
import type { HeldTone } from "@pa/audio";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";
import { useEffect, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { Control, FigureContext, Simulation } from "../_screen/types";
import { happensOf, SPOT_CASES, STRIPE_CASES } from "./cases";
import {
  brightnessCurve,
  COUNTS,
  DISTANCE,
  FAR,
  fringeCurve,
  GRATINGS,
  INITIAL,
  INITIAL_GRATING,
  isBright,
  isDark,
  LASERS,
  lightOf,
  LINES,
  placeOf,
  placesOf,
  PROBE,
  readingsOf,
  SPACING,
  spotsOf,
  stripeAt,
  WAVELENGTH,
  WIDTH,
  withPlace,
  type Slide,
  type SlitsState,
} from "./model";
import { SLITS_PUZZLES } from "./puzzles";
import { SLITS_WALK } from "./walk";

const percent = (level: number) => (level * 100).toFixed(0);
/** A place on the screen that is up, to its own step. */
const signed = (s: SlitsState) => placeOf(s).toFixed(placesOf(s).decimals).replace("-", "−");
/** A word of the grating's own where it has one, else the slits'. */
const word = (slide: Slide, key: string, values?: Record<string, string | number>) => {
  const own = `ls.gr.${key}`;
  return t((slide === "grating" && hasMessage(own) ? own : `ls.${key}`) as MessageKey, values);
};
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
      probe={placeOf(state) * 1e-3}
      layers={{
        beam: Boolean(ctx.layers.beam),
        paths: Boolean(ctx.layers.paths),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={word(state.slide, "figure.label")}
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
  extra: (waves: string, nm: string, short: boolean) =>
    t(short ? "ls.in.extraShort" : "ls.in.extra", { waves, nm }),
  angle: t("ls.in.angle"),
};

/** The stripes are at least a third wider than in a set-up before this one. */
const widened = (s: SlitsState, before: readonly SlitsState[]) => {
  if (s.slide === "grating") return undefined;
  const now = readingsOf(s).fringe;
  if (!s.on || now === undefined) return undefined;
  return before.findLast(
    (b) => b.slide === "slits" && now >= 1.3 * (readingsOf(b).fringe ?? Number.POSITIVE_INFINITY),
  );
};

/** An earlier grating with fewer lines, in the same light. */
const coarser = (s: SlitsState, before: readonly SlitsState[]) =>
  s.on
    ? before.findLast(
        (b) =>
          b.slide === "grating" &&
          b.wavelength === s.wavelength &&
          b.distance === s.distance &&
          s.lines >= 1.3 * b.lines,
      )
    : undefined;
/** An earlier laser, its waves at least 100 nm longer, through the same grating. */
const redder = (s: SlitsState, before: readonly SlitsState[]) =>
  s.on
    ? before.findLast(
        (b) =>
          b.slide === "grating" &&
          b.lines === s.lines &&
          b.distance === s.distance &&
          b.wavelength >= s.wavelength + 100,
      )
    : undefined;
const spot = (s: SlitsState) => ((stripeAt(s, 1) ?? 0) / 10).toFixed(1);

const slide: Control<SlitsState> = {
  kind: "choice",
  id: "slide",
  label: t("ls.slide"),
  options: [
    { value: "slits", label: t("ls.slide.slits") },
    { value: "grating", label: t("ls.slide.grating") },
  ],
  get: (s) => s.slide,
  set: (s, value) => ({ ...s, slide: value as Slide }),
};
const meterOf = (spec: typeof PROBE | typeof FAR): Control<SlitsState> => ({
  kind: "number",
  id: "probe",
  label: t("ls.probe"),
  unit: t("ls.unit.mm"),
  unitName: t("ls.unit.mmName"),
  spec,
  get: placeOf,
  set: (s, mm) => withPlace(s, snap(mm, spec)),
});
const [count, wavelength, spacing, distance]: readonly Control<SlitsState>[] = [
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
];
const width: Control<SlitsState> = {
  kind: "number",
  id: "width",
  label: t("ls.width"),
  unit: t("ls.unit.mm"),
  unitName: t("ls.unit.mmName"),
  spec: WIDTH,
  get: (s) => s.width,
  set: (s, value) => ({ ...s, width: snap(value, WIDTH) }),
};
const lines: Control<SlitsState> = {
  kind: "number",
  id: "lines",
  label: t("ls.lines"),
  unit: t("ls.unit.lines"),
  unitName: t("ls.unit.linesName"),
  spec: LINES,
  presets: { label: t("ls.gratings"), values: GRATINGS },
  get: (s) => s.lines,
  set: (s, value) => ({ ...s, lines: snap(value, LINES) }),
};
const CONTROLS: Readonly<Record<Slide, readonly Control<SlitsState>[]>> = {
  slits: [meterOf(PROBE), slide, count!, wavelength!, spacing!, width, distance!],
  grating: [meterOf(FAR), slide, lines, wavelength!, distance!],
};

const PROMPTS: Readonly<Record<Slide, Simulation<SlitsState>["prompts"]>> = {
  slits: [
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
  grating: [
    {
      id: "first",
      text: t("ls.gr.try.first"),
      found: (s) => isBright(s),
      why: (s) =>
        t("ls.gr.try.first.why", {
          n: Math.round(readingsOf(s).waves),
          mm: Math.abs(s.far),
          lines: s.lines,
        }),
    },
    {
      id: "finer",
      text: t("ls.gr.try.finer"),
      found: (s, before) => coarser(s, before) !== undefined,
      why: (s, before) =>
        t("ls.gr.try.finer.why", { from: spot(coarser(s, before) ?? s), to: spot(s) }),
    },
    {
      id: "colours",
      text: t("ls.gr.try.colours"),
      found: (s, before) => redder(s, before) !== undefined,
      why: (s, before) =>
        t("ls.gr.try.colours.why", { from: spot(redder(s, before) ?? s), to: spot(s) }),
    },
  ],
};

/** The screen for each slide: the same bench, with its own meter, graphs and things to find. */
function screenOf(form: Slide): Simulation<SlitsState> {
  const w = (key: string, values?: Record<string, string | number>) => word(form, key, values);
  const grating = form === "grating";
  const spec = grating ? FAR : PROBE;
  return {
    id: "laser-and-slits",
    name: t("ls.name"),
    subtitle: w("on"),
    colour: "var(--pa-topic-light)",
    question: w("question"),
    lead: w("lead"),
    initial: grating ? INITIAL_GRATING : INITIAL,
    rate: 1,
    slowed: t("ls.time.slowed"),
    controls: CONTROLS[form],
    cases: grating ? SPOT_CASES : STRIPE_CASES,
    happens: happensOf,
    puzzles: SLITS_PUZZLES,
    actions: [
      { id: "listen", label: t("ls.listen") },
      { id: "laser", label: t("ls.switch") },
    ],
    layers: [
      {
        id: "waves",
        label: t("ls.tool.waves"),
        on: false,
        instead: ["paths"],
        tool: { icon: "waves", does: t("ls.tool.waves.does") },
      },
      {
        id: "paths",
        label: t("ls.tool.paths"),
        on: false,
        instead: ["waves"],
        tool: { icon: "ruler", does: t("ls.tool.paths.does") },
      },
      { id: "beam", label: t("ls.layer.beam"), on: true },
      { id: "labels", label: t("ls.layer.labels"), on: false },
    ],
    legend: [
      { group: "laser", letter: "A", label: t("ls.part.laser") },
      { group: "slits", letter: "B", label: w("part.slits") },
      { group: "screen", letter: "C", label: w("part.screen") },
      { group: "meter", letter: "D", label: t("ls.part.meter") },
      { group: "rule", letter: "E", label: t("ls.part.rule") },
    ],
    watch: (s) => ({ value: percent(readingsOf(s).level), unit: t("ls.watch") }),
    readings: (s) => {
      const r = readingsOf(s);
      const none = t("ls.read.none");
      const alone = !grating && s.count === 1;
      return [
        ...(grating
          ? [
              {
                id: "first",
                label: t("ls.gr.read.first"),
                value: `${(stripeAt(s, 1) ?? 0).toFixed(1)} mm`,
              },
              { id: "orders", label: t("ls.row.orders"), value: String(spotsOf(s)) },
            ]
          : [
              {
                id: "fringe",
                label: t("ls.read.fringe"),
                value: r.fringe === undefined ? none : `${r.fringe.toFixed(2)} mm`,
              },
            ]),
        { id: "path", label: t("ls.read.path"), value: alone ? none : `${r.path.toFixed(0)} nm` },
        { id: "waves", label: t("ls.read.waves"), value: alone ? none : r.waves.toFixed(2) },
        ...(grating
          ? []
          : [
              {
                id: "envelope",
                label: t("ls.read.envelope"),
                value: `${r.envelope.toFixed(1)} mm`,
              },
            ]),
        { id: "level", label: t("ls.read.level"), value: `${percent(r.level)}%` },
        {
          id: "step",
          label: t("ls.read.step"),
          value: t(
            !s.on
              ? "ls.read.off"
              : alone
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
        xMin: spec.min,
        xMax: spec.max,
        yMax: 1.05,
        line: brightnessCurve,
        point: (s) => [placeOf(s), readingsOf(s).level],
        curve: (s) =>
          grating
            ? `${s.wavelength} ${s.lines} ${s.distance} ${s.on}`
            : `${s.wavelength} ${s.count} ${s.spacing} ${s.width} ${s.distance} ${s.on}`,
        caption: () => t("ls.graph.caption"),
        label: (s) => t("ls.graph.label", { x: signed(s), y: percent(readingsOf(s).level) }),
      },
      {
        id: "spacing",
        name: w("apart.name"),
        title: w("apart.title"),
        xLabel: t("ls.apart.x"),
        yLabel: w("apart.y"),
        xMax: 100,
        yMax: grating ? 400 : 6.5,
        line: fringeCurve,
        point: (s) => [s.distance, (grating ? stripeAt(s, 1) : readingsOf(s).fringe) ?? 0],
        curve: (s) =>
          grating ? `${s.wavelength} ${s.lines}` : `${s.wavelength} ${s.spacing} ${s.count === 1}`,
        caption: (s) => (!grating && s.count === 1 ? t("ls.apart.none") : w("apart.caption")),
        label: (s) =>
          !grating && s.count === 1
            ? t("ls.apart.none")
            : w("apart.label", {
                x: s.distance,
                y: grating
                  ? (stripeAt(s, 1) ?? 0).toFixed(0)
                  : (readingsOf(s).fringe ?? 0).toFixed(2),
              }),
      },
    ],
    walk: SLITS_WALK,
    prompts: PROMPTS[form],
    why: w("why"),
    timeNote: t("ls.time.slowed"),
    hint: t("ls.figure.hint"),
    readout: (s) =>
      s.on
        ? t("ls.readout", { y: signed(s), level: percent(readingsOf(s).level) })
        : t("ls.readout.off"),
    encode: (s) => ({
      ...(s.slide === "grating"
        ? { s: "grating", l: String(s.lines), y: s.far.toFixed(0) }
        : {
            n: String(s.count),
            d: s.spacing.toFixed(2),
            a: s.width.toFixed(2),
            y: s.probe.toFixed(1),
          }),
      nm: String(s.wavelength),
      cm: String(s.distance),
      on: s.on ? "1" : "0",
    }),
    decode: (query, initial) => {
      const p = new URLSearchParams(query);
      const num = (key: string, spec: NumberSpec, otherwise: number) => {
        const raw = p.get(key);
        const v = raw === null ? Number.NaN : Number(raw);
        return Number.isFinite(v) ? snap(v, spec) : otherwise;
      };
      const asked = p.get("s");
      const slide = asked === "grating" || asked === "slits" ? asked : initial.slide;
      const inIt = slide === "grating";
      return {
        slide,
        wavelength: num("nm", WAVELENGTH, initial.wavelength),
        count: COUNTS.find((c) => c === Number(p.get("n"))) ?? initial.count,
        spacing: num("d", SPACING, initial.spacing),
        width: num("a", WIDTH, initial.width),
        lines: num("l", LINES, initial.lines),
        distance: num("cm", DISTANCE, initial.distance),
        probe: inIt ? initial.probe : num("y", PROBE, initial.probe),
        far: inIt ? num("y", FAR, initial.far) : initial.far,
        on: p.get("on") !== "0",
      };
    },
    same: (a, b) =>
      a.slide === b.slide &&
      a.wavelength === b.wavelength &&
      a.count === b.count &&
      a.spacing === b.spacing &&
      a.width === b.width &&
      a.lines === b.lines &&
      a.distance === b.distance &&
      a.probe === b.probe &&
      a.far === b.far &&
      a.on === b.on,
    figure: (ctx) => <Figure ctx={ctx} />,
    inside: (ctx) => (
      <ScreenInside
        light={lightOf(ctx.state)}
        probe={placeOf(ctx.state) * 1e-3}
        half={spec.max * 1e-3}
        step={spec.step * 1e-3}
        waves={Boolean(ctx.layers.waves)}
        paths={Boolean(ctx.layers.paths)}
        paused={ctx.paused}
        still={ctx.still}
        onProbe={(m) => ctx.set(withPlace(ctx.state, snap(m * 1e3, spec)))}
        words={
          grating
            ? {
                ...IN_WORDS,
                title: [t("ls.gr.in.title"), t("ls.gr.in.titleShort")] as const,
                one: t("ls.gr.in.one"),
                next: t("ls.gr.in.next"),
                sum: t("ls.gr.in.sum"),
              }
            : IN_WORDS
        }
      />
    ),
  };
}

const FORMS = { slits: screenOf("slits"), grating: screenOf("grating") };
export const LASER_AND_SLITS: Simulation<SlitsState> = {
  ...FORMS.slits,
  forms: { all: [FORMS.slits, FORMS.grating], of: (s) => FORMS[s.slide] },
};

export function LaserAndSlits() {
  return <SimulationScreen sim={LASER_AND_SLITS} />;
}
