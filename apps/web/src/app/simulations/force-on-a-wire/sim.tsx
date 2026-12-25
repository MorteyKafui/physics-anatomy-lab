"use client";

import { WireFigure, WireInside, type WireSetup } from "@pa/apparatus/force-on-a-wire";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/force-on-a-wire";
import { useMemo } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, NumberControl, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  ampsText,
  ANGLE,
  CURRENT,
  fieldOf,
  forceOf,
  formulaOf,
  GAP,
  gramsOf,
  gramsText,
  INITIAL,
  leastAngle,
  linesOf,
  mN,
  mT,
  settled,
  wayOf,
  WIRE,
  type WireState,
} from "./model";
import { WIRE_PUZZLES } from "./puzzles";
import { WIRE_WALK } from "./walk";

const setupOf = (s: WireState): WireSetup => ({ ...s, force: forceOf(s) * 1e3 });

function Bench({ ctx }: { ctx: FigureContext<WireState> }) {
  const { state: s, set, hiding } = ctx;
  return (
    <WireFigure
      setup={setupOf(s)}
      grams={gramsText(gramsOf(s))}
      amps={hiding ? "? A" : ampsText(s.current)}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("fw.figure.label", { g: gramsText(gramsOf(s)) })}
      onTurn={(angle) => set(settled({ ...s, angle: snap(angle, ANGLE) }))}
    />
  );
}

function Inside({ ctx }: { ctx: FigureContext<WireState> }) {
  const { state: s, layers } = ctx;
  const { gap, swapped, angle, current, wire } = s;
  const bent = layers.own ? current : 0;
  const lines = useMemo(
    () => (layers.lines ? linesOf({ gap, swapped, angle, wire, current: bent }) : ""),
    [layers.lines, gap, swapped, angle, wire, bent],
  );
  const reads = t("fw.in.reads", { b: mT(fieldOf(s.gap)), f: mN(forceOf(s)) });
  return (
    <WireInside
      setup={setupOf(s)}
      lines={lines}
      reads={reads}
      words={{
        title: t(layers.own && layers.lines ? "fw.in.title.own" : "fw.in.title"),
        end: t("fw.in.end"),
        above: t("fw.in.above", { a: s.angle }),
        field: t("fw.in.field"),
        current: t("fw.in.current"),
        force: t("fw.in.force"),
      }}
      label={t("fw.in.label", { reads, way: t(`fw.way.${wayOf(s)}`), a: s.angle })}
    />
  );
}

type Numbered = "current" | "wire" | "angle" | "gap";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  current: CURRENT,
  wire: WIRE,
  angle: ANGLE,
  gap: GAP,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  note?: (s: WireState) => string,
): NumberControl<WireState> => ({
  kind: "number",
  id,
  label: t(`fw.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  ...(note && { note }),
  get: (s) => s[id],
  set: (s, v) => settled({ ...s, [id]: snap(v, SPECS[id]) }),
});

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const force = (s: WireState) => forceOf(s) * 1e3;
/** The most the force can be on this graph, mN, whichever way it goes. */
const mostOn = (id: "current" | "wire" | "angle") => (s: WireState) =>
  topFor(
    Math.abs(
      force(
        id === "current"
          ? { ...s, current: CURRENT.max }
          : id === "wire"
            ? { ...s, wire: WIRE.max }
            : { ...s, angle: 90 },
      ),
    ),
  );
const both = (id: "current" | "wire" | "angle") => {
  const most = mostOn(id);
  const below = (s: WireState) => id === "current" || force(s) < 0;
  return {
    yMax: (s: WireState) => (id === "current" || !below(s) ? most(s) : 0),
    yMin: (s: WireState) => (below(s) ? -most(s) : 0),
  };
};
const steps = (from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const GRAPHS: readonly [Graph<WireState>, ...Graph<WireState>[]] = [
  {
    id: "current",
    name: t("fw.graph.current"),
    title: t("fw.graph.current.title"),
    xLabel: t("fw.graph.current.x"),
    yLabel: t("fw.graph.y"),
    xMin: CURRENT.min,
    xMax: CURRENT.max,
    ...both("current"),
    line: (s) =>
      [CURRENT.min, 0, CURRENT.max].map((i) => [i, force({ ...s, current: i })] as const),
    point: (s) => [s.current, force(s)],
    curve: (s) => `${s.wire} ${s.angle} ${s.gap} ${s.swapped}`,
    caption: () => t("fw.graph.current.caption"),
    label: (s) => t("fw.graph.label", { f: mN(forceOf(s)), way: t(`fw.way.${wayOf(s)}`) }),
  },
  {
    id: "wire",
    name: t("fw.graph.wire"),
    title: t("fw.graph.wire.title"),
    xLabel: t("fw.graph.wire.x"),
    yLabel: t("fw.graph.y"),
    xMax: WIRE.max,
    ...both("wire"),
    line: (s) => [
      [0, 0],
      ...steps(WIRE.min, WIRE.max, 36).map((wire) => [wire, force({ ...s, wire })] as const),
    ],
    point: (s) => [s.wire, force(s)],
    curve: (s) => `${s.current} ${s.angle} ${s.gap} ${s.swapped}`,
    caption: () => t("fw.graph.wire.caption"),
    label: (s) => t("fw.graph.label", { f: mN(forceOf(s)), way: t(`fw.way.${wayOf(s)}`) }),
  },
  {
    id: "angle",
    name: t("fw.graph.angle"),
    title: t("fw.graph.angle.title"),
    xLabel: t("fw.graph.angle.x"),
    yLabel: t("fw.graph.y"),
    xMax: ANGLE.max,
    ...both("angle"),
    line: (s) =>
      steps(leastAngle(s), 90, 45).map((angle) => [angle, force({ ...s, angle })] as const),
    point: (s) => [s.angle, force(s)],
    curve: (s) => `${s.current} ${s.wire} ${s.gap} ${s.swapped}`,
    caption: (s) => t(leastAngle(s) > 0 ? "fw.graph.angle.touch" : "fw.graph.angle.caption"),
    label: (s) => t("fw.graph.label", { f: mN(forceOf(s)), way: t(`fw.way.${wayOf(s)}`) }),
  },
];

// ---------- something to find ----------
const alike = (a: WireState, b: WireState, ...keys: (keyof WireState)[]) =>
  keys.every((k) => a[k] === b[k]);
/** The same wire with half the current, before this. */
const halfOf = (s: WireState, before: readonly WireState[]) =>
  before.findLast(
    (b) => alike(b, s, "wire", "angle", "gap", "swapped") && s.current === 2 * b.current,
  );
/** Two whole wires put in, one longer by a centimetre or more, both past the poles. */
const shorter = (s: WireState, before: readonly WireState[]) =>
  s.wire >= 9 && s.current !== 0
    ? before.findLast(
        (b) => alike(b, s, "current", "angle", "gap", "swapped") && b.wire <= s.wire / 2 + 0.01,
      )
    : undefined;

const encode = (s: WireState): Record<string, string> => ({
  i: String(s.current),
  l: String(s.wire),
  a: String(s.angle),
  d: String(s.gap),
  n: s.swapped ? "right" : "left",
});

export const FORCE_ON_A_WIRE: Simulation<WireState> = {
  id: "force-on-a-wire",
  name: t("fw.name"),
  subtitle: t("fw.on"),
  colour: "var(--pa-topic-electricity)",
  question: t("fw.question"),
  lead: t("fw.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("fw.time"),
  controls: [
    number("current", "A", t("fw.unit.a"), (s) =>
      t(s.current < 0 ? "fw.current.back" : "fw.current.note"),
    ),
    number("wire", "cm", t("fw.unit.cm"), () => t("fw.wire.note")),
    number("angle", "°", t("fw.unit.deg"), (s) =>
      leastAngle(s) > 0 ? t("fw.angle.least", { a: leastAngle(s) }) : t("fw.angle.note"),
    ),
    number("gap", "cm", t("fw.unit.cm"), (s) => t("fw.gap.note", { b: mT(fieldOf(s.gap)) })),
  ],
  actions: [
    {
      id: "reverse",
      label: t("fw.reverse"),
      set: (s) => ({ ...s, current: -s.current + 0 }),
      said: (s) => t(`fw.said.${wayOf(s)}`),
      off: (s) => s.current === 0,
    },
    {
      id: "swap",
      label: t("fw.swap"),
      set: (s) => ({ ...s, swapped: !s.swapped }),
      said: (s) => t(`fw.said.${wayOf(s)}`),
    },
  ],
  layers: [
    {
      id: "lines",
      label: t("fw.tool.lines"),
      on: true,
      tool: { icon: "waves", does: t("fw.tool.lines.does") },
    },
    { id: "own", label: t("fw.layer.own"), on: false },
    { id: "labels", label: t("fw.layer.labels"), on: false },
  ],
  legend: (["magnets", "wire", "balance", "supply", "stand"] as const).map((group, i) => ({
    group,
    letter: "ABCDE"[i]!,
    label: t(`fw.part.${group}`),
  })),
  watch: (s) => ({
    value: gramsText(gramsOf(s)).split(" ")[0]!,
    unit: t("fw.watch"),
  }),
  happens: happensOf,
  puzzles: WIRE_PUZZLES,
  readings: (s) => [
    { id: "balance", label: t("fw.read.balance"), value: gramsText(gramsOf(s)) },
    { id: "force", label: t("fw.read.force"), value: mN(forceOf(s)) },
    { id: "formula", label: t("fw.read.formula"), value: mN(formulaOf(s)) },
    { id: "field", label: t("fw.read.field"), value: mT(fieldOf(s.gap)) },
    {
      id: "way",
      label: t("fw.read.way"),
      value: t(`fw.way.${wayOf(s)}` as MessageKey),
      status: true,
    },
  ],
  graphs: GRAPHS,
  walk: WIRE_WALK,
  prompts: [
    {
      id: "double",
      text: t("fw.try.double"),
      found: (s, before) => s.current !== 0 && halfOf(s, before) !== undefined,
      why: (s, before) =>
        t("fw.try.double.why", {
          from: gramsText(gramsOf(halfOf(s, before) ?? s)),
          to: gramsText(gramsOf(s)),
        }),
    },
    {
      id: "down",
      text: t("fw.try.down"),
      found: (s) => wayOf(s) === "down",
      why: (s) => t("fw.try.down.why", { g: gramsText(gramsOf(s)) }),
    },
    {
      id: "nothing",
      text: t("fw.try.nothing"),
      found: (s) => s.current !== 0 && s.angle === 0,
      why: () => t("fw.try.nothing.why"),
    },
    {
      id: "long",
      text: t("fw.try.long"),
      found: (s, before) => shorter(s, before) !== undefined,
      why: (s, before) => {
        const b = shorter(s, before) ?? s;
        return t("fw.try.long.why", {
          from: b.wire,
          to: s.wire,
          times: (forceOf(s) / forceOf(b)).toFixed(1),
        });
      },
    },
  ],
  why: t("fw.why"),
  timeNote: t("fw.time"),
  hint: t("fw.hint"),
  readout: (s) => `${ampsText(s.current)}, ${s.wire} cm, ${s.angle}°: ${gramsText(gramsOf(s))}`,
  encode,
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, id: Numbered) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
    };
    return settled({
      current: num("i", "current"),
      wire: num("l", "wire"),
      angle: num("a", "angle"),
      gap: num("d", "gap"),
      swapped: p.get("n") === "right",
    });
  },
  same: (a, b) => alike(a, b, "current", "wire", "angle", "gap", "swapped"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** The force on a wire between two magnets, weighed on a balance. */
export function ForceOnAWire() {
  return <SimulationScreen sim={FORCE_ON_A_WIRE} />;
}
