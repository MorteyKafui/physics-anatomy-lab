"use client";

import { CoilFigure, CoilInside, REACH } from "@pa/apparatus/magnet-and-coil";
import type { CoilInsideMoment, CoilMoment, CoilSetup } from "@pa/apparatus/magnet-and-coil";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/magnet-and-coil";
import { useCallback, useMemo } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type {
  Control,
  FigureContext,
  Graph,
  NumberControl,
  Reading,
  Run,
  Simulation,
  TryThis,
} from "../_screen/types";
import { Hand } from "./hand";
import { happensOf } from "./happens";
import {
  coilAt,
  deepOf,
  FIELD,
  generatorPeak,
  hardestPush,
  henriesOf,
  INITIAL,
  linesAcross,
  linesOfMagnet,
  LOOPS,
  microwebers,
  milliamps,
  millinewtons,
  ohmsOf,
  passTime,
  peakCurrent,
  peakOf,
  pushAt,
  pushOf,
  RATE,
  SPEED,
  TURN_INITIAL,
  turnAt,
  TURNS,
  volts,
  type CoilState,
  type Look,
} from "./model";
import { COIL_PUZZLES } from "./puzzles";
import { COIL_WALK } from "./walk";

/** The ends of the meter's scale: mA with the magnet, V with the generator. */
const MOST = { push: 0.08, turn: 1.2 } as const;

/** One magnet, one hand: the bench moves it and the inside view shows the same moment. */
const hand = new Hand();

/** Everything there is to see now, whether the winder, the handle or a hand moves it. */
function useMoment(ctx: FigureContext<CoilState>) {
  const { state: s, clock } = ctx;
  const hear = useCallback(
    (draw: () => void) => {
      const drop = [
        clock.hear(() => {
          if (clock.mode !== "held") hand.clear();
          draw();
        }),
        hand.hear(draw),
      ];
      return () => drop.forEach((d) => d());
    },
    [clock],
  );
  const now = useCallback((): CoilMoment & Omit<CoilInsideMoment, "place" | "angle"> => {
    const held = clock.mode === "held";
    const time = held ? 0 : clock.time;
    if (s.look === "turn") {
      const m = turnAt(s, time);
      return {
        place: 0,
        angle: m.angle,
        needle: m.out / MOST.turn,
        top: t("mc.meter.top", { v: volts(m.top) }),
        flow: m.emf / MOST.turn,
        push: 0,
        reads: `Φ = ${microwebers(m.flux)}, E = ${volts(m.emf)}`,
      };
    }
    let m = pushAt(s, time);
    if (held) {
      const place = hand.place ?? -REACH;
      const at = coilAt(s, place, hand.speed);
      // A hand is far too slow for the coil's own inductance to matter.
      const current = s.open ? 0 : at.emf / ohmsOf(s.turns);
      hand.top = Math.max(hand.top, Math.abs(current));
      m = { place, ...at, current, top: hand.top, push: pushOf(s, at.slope, current) };
    }
    return {
      place: m.place,
      angle: 0,
      needle: m.current / MOST.push,
      top: t("mc.meter.top", { v: milliamps(m.top) }),
      flow: (m.current / MOST.push) * 2,
      push: m.push * 1e3,
      reads: `Φ = ${microwebers(m.flux)}, E = ${volts(m.emf)}, I = ${milliamps(m.current)}`,
    };
  }, [s, clock]);
  return { hear, now };
}

function Bench({ ctx }: { ctx: FigureContext<CoilState> }) {
  const { state: s, clock } = ctx;
  const { hear, now } = useMoment(ctx);
  const setup: CoilSetup = useMemo(
    () =>
      s.look === "push"
        ? { kind: "push", turns: s.turns, deep: deepOf(s.turns), south: s.south, open: s.open }
        : { kind: "turn", turns: ctx.hiding ? 180 : s.loops, split: s.split },
    [s, ctx.hiding],
  );
  return (
    <CoilFigure
      setup={setup}
      hear={hear}
      moment={now}
      scale={
        s.look === "push"
          ? { unit: "mA", most: String(MOST.push * 1e3) }
          : { unit: "V", most: String(MOST.turn) }
      }
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t(`mc.figure.${s.look}`)}
      onDrag={(place) => {
        if (place === null) return;
        if (clock.mode !== "held") {
          // Taken from the winder where it is.
          hand.clear();
          clock.hold();
        }
        hand.drag(place);
      }}
    />
  );
}

function Inside({ ctx }: { ctx: FigureContext<CoilState> }) {
  const { state: s } = ctx;
  const { hear, now } = useMoment(ctx);
  const shown = Boolean(ctx.layers.flow);
  return (
    <CoilInside
      kind={s.look}
      deep={deepOf(s.turns)}
      south={s.south}
      lines={!shown ? "" : s.look === "push" ? linesOfMagnet() : linesAcross(s.field)}
      hear={hear}
      moment={now}
      words={{
        title: t(`mc.in.${s.look}`),
        field: t("mc.in.field"),
        current: t(s.look === "push" ? "mc.in.current" : "mc.in.drives"),
        push: t("mc.in.back"),
      }}
      label={t(`mc.in.${s.look}.label`)}
    />
  );
}

// ---------- controls ----------
type Numbered = "speed" | "turns" | "rate" | "loops" | "field";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  speed: SPEED,
  turns: TURNS,
  rate: RATE,
  loops: LOOPS,
  field: FIELD,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  note?: (s: CoilState) => string,
): NumberControl<CoilState> => ({
  kind: "number",
  id,
  label: t(`mc.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  ...(note && { note }),
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
});
const LOOK: Control<CoilState> = {
  kind: "choice",
  id: "look",
  label: t("mc.look"),
  options: (["push", "turn"] as const).map((value) => ({ value, label: t(`mc.look.${value}`) })),
  get: (s) => s.look,
  set: (s, look) => ({ ...s, look: look as Look }),
};
const CONTROLS: Readonly<Record<Look, readonly Control<CoilState>[]>> = {
  push: [
    LOOK,
    number("speed", "m/s", t("mc.unit.ms")),
    number("turns", "", t("mc.unit.turns"), (s) =>
      t("mc.turns.note", { r: ohmsOf(s.turns).toFixed(1) }),
    ),
    {
      kind: "choice",
      id: "first",
      label: t("mc.first"),
      options: (["north", "south"] as const).map((value) => ({
        value,
        label: t(`mc.first.${value}`),
      })),
      get: (s) => (s.south ? "south" : "north"),
      set: (s, v) => ({ ...s, south: v === "south" }),
    },
  ],
  turn: [
    LOOK,
    number("rate", t("mc.unit.rate"), t("mc.unit.rate.name")),
    number("loops", "", t("mc.unit.turns")),
    number("field", "mT", t("mc.unit.mt")),
    {
      kind: "choice",
      id: "rings",
      label: t("mc.rings"),
      options: (["whole", "split"] as const).map((value) => ({
        value,
        label: t(`mc.rings.${value}`),
      })),
      note: (s) => t(s.split ? "mc.rings.split.note" : "mc.rings.whole.note"),
      get: (s) => (s.split ? "split" : "whole"),
      set: (s, v) => ({ ...s, split: v === "split" }),
    },
  ],
};

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v * (1 - 1e-9))!;
};
/** A graph of the highest e.m.f. or current against one thing. */
const against = (
  id: string,
  x: Numbered,
  peak: (s: CoilState) => number,
  curve: (s: CoilState) => string,
  value: (v: number) => string,
): Graph<CoilState> => {
  const { max } = SPECS[x];
  return {
    id,
    name: t(`mc.graph.${id}` as MessageKey),
    title: t(`mc.graph.${id}.title` as MessageKey),
    xLabel: t(`mc.graph.${x}.x` as MessageKey),
    yLabel: t(id === "flow" ? "mc.graph.y.current" : "mc.graph.y.emf"),
    xMax: max,
    yMax: (s) => topFor(peak({ ...s, [x]: max })),
    line: (s) => [
      [0, 0],
      ...Array.from({ length: 25 }, (_, i) => {
        const at = SPECS[x].min + ((max - SPECS[x].min) * i) / 24;
        return [at, peak({ ...s, [x]: at })] as const;
      }),
    ],
    point: (s) => [s[x], peak(s)],
    curve,
    caption: () => t(`mc.graph.${id}.caption` as MessageKey),
    label: (s) => t("mc.graph.label", { v: value(peak(s)) }),
  };
};
const PUSH_GRAPHS: readonly [Graph<CoilState>, ...Graph<CoilState>[]] = [
  against("speed", "speed", peakOf, (s) => `${s.turns}`, volts),
  against("turns", "turns", peakOf, (s) => `${s.speed}`, volts),
  against(
    "flow",
    "turns",
    (s) => peakCurrent(s) * 1e3,
    (s) => `${s.speed} ${s.open}`,
    (v) => milliamps(v / 1e3),
  ),
];
const TURN_GRAPHS: readonly [Graph<CoilState>, ...Graph<CoilState>[]] = [
  against("rate", "rate", generatorPeak, (s) => `${s.loops} ${s.field}`, volts),
  against("field", "field", generatorPeak, (s) => `${s.loops} ${s.rate}`, volts),
];

const PUSH_RUN: Run<CoilState> = {
  release: t("mc.run.push"),
  hold: t("mc.run.push.hold"),
  said: t("mc.run.push.said"),
  ends: { at: passTime, said: () => t("mc.run.push.end") },
  step: 5,
  span: passTime,
  time: {
    unit: "ms",
    axis: t("mc.time.ms"),
    rates: [
      { rate: 1000, label: t("mc.rate.real") },
      { rate: 100, label: t("mc.rate.ten") },
      { rate: 20, label: t("mc.rate.fifty") },
    ],
  },
  tracks: [
    {
      id: "emf",
      name: t("mc.track.emf"),
      title: t("mc.track.emf.title"),
      yLabel: t("mc.track.emf.y"),
      lines: [{ name: t("mc.track.emf"), at: (s, ms) => pushAt(s, ms).emf }],
      range: (s) => [-topFor(peakOf(s)), topFor(peakOf(s))],
      label: (s) => t(s.south ? "mc.track.emf.south" : "mc.track.emf.north"),
    },
    {
      id: "flux",
      name: t("mc.track.flux"),
      title: t("mc.track.flux.title"),
      yLabel: t("mc.track.flux.y"),
      lines: [{ name: t("mc.track.flux"), at: (s, ms) => pushAt(s, ms).flux * 1e6 }],
      range: (s) => (s.south ? [-80, 0] : [0, 80]),
      label: () => t("mc.track.flux.label"),
    },
    {
      id: "push",
      name: t("mc.track.push"),
      title: t("mc.track.push.title"),
      yLabel: t("mc.track.push.y"),
      lines: [{ name: t("mc.track.push"), at: (s, ms) => pushAt(s, ms).push * 1e3 }],
      range: (s) => [-topFor(hardestPush(s) * 1e3), 0],
      label: () => t("mc.track.push.label"),
    },
  ],
};
const TURN_RUN: Run<CoilState> = {
  release: t("mc.run.turn"),
  hold: t("mc.run.turn.hold"),
  said: t("mc.run.turn.said"),
  step: 0.025,
  span: 2,
  time: {
    unit: "s",
    axis: t("mc.time.s"),
    rates: [
      { rate: 1, label: t("mc.rate.real") },
      { rate: 0.2, label: t("mc.rate.five") },
    ],
  },
  tracks: [
    {
      id: "out",
      name: t("mc.track.out"),
      title: t("mc.track.out.title"),
      yLabel: t("mc.track.emf.y"),
      lines: [{ name: t("mc.track.out"), at: (s, time) => turnAt(s, time).out }],
      range: (s) => [s.split ? 0 : -topFor(generatorPeak(s)), topFor(generatorPeak(s))],
      label: (s) => t(s.split ? "mc.track.out.split" : "mc.track.out.whole"),
    },
    {
      id: "flux",
      name: t("mc.track.flux"),
      title: t("mc.track.flux.title"),
      yLabel: t("mc.track.flux.y"),
      lines: [{ name: t("mc.track.flux"), at: (s, time) => turnAt(s, time).flux * 1e6 }],
      range: () => [-200, 200],
      label: () => t("mc.track.flux.turn"),
    },
  ],
};

// ---------- something to find ----------
const alike = (a: CoilState, b: CoilState, ...keys: (keyof CoilState)[]) =>
  keys.every((k) => a[k] === b[k]);
/** The same set-up with half of one thing, before this. */
const halfOf = (
  x: Numbered,
  s: CoilState,
  before: readonly CoilState[],
  ...keys: (keyof CoilState)[]
) => before.findLast((b) => alike(b, s, "look", ...keys) && Math.abs(s[x] - 2 * b[x]) < 1e-9);
const slow = (s: CoilState, before: readonly CoilState[]) => halfOf("speed", s, before, "turns");
const few = (s: CoilState, before: readonly CoilState[]) =>
  s.open ? undefined : halfOf("turns", s, before, "speed", "open");
const gentle = (s: CoilState, before: readonly CoilState[]) =>
  halfOf("rate", s, before, "loops", "field");
const twin = (s: CoilState, before: readonly CoilState[]) =>
  before.findLast(
    (b) =>
      b.look === "turn" &&
      b.rate !== s.rate &&
      Math.abs(generatorPeak(b) / generatorPeak(s) - 1) < 0.03,
  );
const PROMPTS: Readonly<Record<Look, readonly TryThis<CoilState>[]>> = {
  push: [
    {
      id: "faster",
      text: t("mc.try.faster"),
      found: (s, before) => slow(s, before) !== undefined,
      why: (s, before) =>
        t("mc.try.faster.why", { from: volts(peakOf(slow(s, before) ?? s)), to: volts(peakOf(s)) }),
    },
    {
      id: "other",
      text: t("mc.try.other"),
      found: (s) => s.south,
      why: () => t("mc.try.other.why"),
    },
    {
      id: "turns",
      text: t("mc.try.turns"),
      found: (s, before) => few(s, before) !== undefined,
      why: (s, before) => {
        const b = few(s, before) ?? s;
        return t("mc.try.turns.why", {
          from: milliamps(peakCurrent(b)),
          to: milliamps(peakCurrent(s)),
          r: ohmsOf(b.turns).toFixed(1),
          r2: ohmsOf(s.turns).toFixed(1),
        });
      },
    },
    {
      id: "free",
      text: t("mc.try.free"),
      found: (s) => s.open,
      why: (s) => t("mc.try.free.why", { v: volts(peakOf(s)) }),
    },
  ],
  turn: [
    {
      id: "quicker",
      text: t("mc.try.quicker"),
      found: (s, before) => gentle(s, before) !== undefined,
      why: (s, before) =>
        t("mc.try.quicker.why", {
          from: volts(generatorPeak(gentle(s, before) ?? s)),
          to: volts(generatorPeak(s)),
        }),
    },
    {
      id: "same",
      text: t("mc.try.same"),
      found: (s, before) => twin(s, before) !== undefined,
      why: (s) => t("mc.try.same.why", { v: volts(generatorPeak(s)) }),
    },
    {
      id: "oneway",
      text: t("mc.try.oneway"),
      found: (s) => s.split,
      why: () => t("mc.try.oneway.why"),
    },
  ],
};

// ---------- the share link ----------
const encode = (s: CoilState): Record<string, string> =>
  s.look === "push"
    ? {
        look: s.look,
        v: String(s.speed),
        n: String(s.turns),
        first: s.south ? "south" : "north",
        ...(s.open && { switch: "open" }),
      }
    : {
        look: s.look,
        f: String(s.rate),
        n: String(s.loops),
        b: String(s.field),
        rings: s.split ? "split" : "whole",
      };
function decode(query: string, initial: CoilState): CoilState {
  const p = new URLSearchParams(query);
  const num = (key: string, id: Numbered) => {
    const raw = p.get(key);
    const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
    return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
  };
  const look = (["push", "turn"] as const).find((l) => l === p.get("look")) ?? initial.look;
  return look === "push"
    ? {
        ...initial,
        look,
        speed: num("v", "speed"),
        turns: num("n", "turns"),
        south: p.get("first") === "south",
        open: p.get("switch") === "open",
      }
    : {
        ...initial,
        look,
        rate: num("f", "rate"),
        loops: num("n", "loops"),
        field: num("b", "field"),
        split: p.get("rings") === "split",
      };
}

const readingsFor = (s: CoilState): readonly Reading[] =>
  s.look === "push"
    ? [
        { id: "emf", label: t("mc.read.emf"), value: volts(peakOf(s)) },
        { id: "current", label: t("mc.read.current"), value: milliamps(peakCurrent(s)) },
        { id: "ohms", label: t("mc.read.ohms"), value: `${ohmsOf(s.turns).toFixed(1)} Ω` },
        {
          id: "henries",
          label: t("mc.read.henries"),
          value: `${(henriesOf(s.turns) * 1e3).toFixed(2)} mH`,
        },
        { id: "push", label: t("mc.read.push"), value: millinewtons(hardestPush(s)) },
        {
          id: "is",
          label: t("mc.read.is"),
          value: t(s.open ? "mc.is.open" : "mc.is.closed"),
          status: true,
        },
      ]
    : [
        { id: "peak", label: t("mc.read.peak"), value: volts(generatorPeak(s)) },
        { id: "period", label: t("mc.read.period"), value: `${(1 / s.rate).toFixed(3)} s` },
        { id: "flux", label: t("mc.read.flux"), value: microwebers(turnAt(s, 0).flux) },
        {
          id: "is",
          label: t("mc.read.is"),
          value: t(s.split ? "mc.is.direct" : "mc.is.alternating"),
          status: true,
        },
      ];

const PARTS: Readonly<Record<Look, readonly string[]>> = {
  push: ["magnet", "coil", "tube", "winder", "switch", "meter"],
  turn: ["field", "loop", "rings", "shaft", "meter"],
};
function screenOf(look: Look): Simulation<CoilState> {
  const isPush = look === "push";
  return {
    id: "magnet-and-coil",
    name: t("mc.name"),
    subtitle: t("mc.on"),
    colour: "var(--pa-topic-electricity)",
    question: t(`mc.${look}.question`),
    lead: t(`mc.${look}.lead`),
    initial: isPush ? INITIAL : TURN_INITIAL,
    rate: isPush ? 100 : 1,
    run: isPush ? PUSH_RUN : TURN_RUN,
    controls: CONTROLS[look],
    actions: isPush
      ? [
          {
            id: "switch",
            label: (s) => t(s.open ? "mc.switch.close" : "mc.switch.open"),
            set: (s) => ({ ...s, open: !s.open }),
            said: (s) => t(s.open ? "mc.said.open" : "mc.said.closed"),
          },
        ]
      : [],
    layers: [
      {
        id: "flow",
        label: t("mc.tool.lines"),
        on: true,
        tool: { icon: "waves", does: t("mc.tool.lines.does") },
      },
      { id: "labels", label: t("mc.layer.labels"), on: false },
    ],
    legend: PARTS[look].map((group, i) => ({
      group,
      letter: "ABCDEF"[i]!,
      label: t(`mc.part.${group === "meter" ? `meter.${look}` : group}` as MessageKey),
    })),
    watch: (s) => ({
      value: (isPush ? peakOf(s) : generatorPeak(s)).toFixed(3),
      unit: t("mc.watch"),
    }),
    happens: happensOf,
    puzzles: COIL_PUZZLES,
    readings: readingsFor,
    graphs: isPush ? PUSH_GRAPHS : TURN_GRAPHS,
    walk: COIL_WALK,
    prompts: PROMPTS[look],
    why: t(`mc.${look}.why`),
    timeNote: t("mc.time.note"),
    hint: t(`mc.hint.${look}`),
    readout: (s) =>
      isPush
        ? `${s.speed.toFixed(2)} m/s, ${t("mc.readout.turns", { n: s.turns })}: ${volts(peakOf(s))}`
        : `${s.rate.toFixed(1)} ${t("mc.unit.rate")}, ${s.field} mT: ${volts(generatorPeak(s))}`,
    encode,
    decode,
    same: (a, b) => {
      const [x, y] = [encode(a), encode(b)];
      return Object.keys({ ...x, ...y }).every((k) => x[k] === y[k]);
    },
    figure: (ctx) => <Bench ctx={ctx} />,
    inside: (ctx) => <Inside ctx={ctx} />,
  };
}
const FORMS = { push: screenOf("push"), turn: screenOf("turn") };
export const MAGNET_AND_COIL: Simulation<CoilState> = {
  ...FORMS.push,
  forms: { all: Object.values(FORMS), of: (s) => FORMS[s.look] },
};

/** A magnet sent through a coil, and a coil turned between magnets. */
export function MagnetAndCoil() {
  return <SimulationScreen sim={MAGNET_AND_COIL} />;
}
