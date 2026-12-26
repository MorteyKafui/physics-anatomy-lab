"use client";

import { HydrogenInside, Spectroscope } from "@pa/apparatus/light-from-hydrogen";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/light-from-hydrogen";
import { useMemo } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  ANGLE,
  angleOf,
  brightAt,
  colourName,
  corners,
  degrees,
  electronvolts,
  energyOf,
  FROM,
  GRATINGS,
  HIGHEST,
  INITIAL,
  jumpFrom,
  jumpTo,
  kindOf,
  levelOf,
  lineOf,
  measured,
  nanometres,
  onWire,
  perMetre,
  raysOf,
  shortestOf,
  TO,
  wavelengthOf,
  type HydrogenState,
} from "./model";
import { HYDROGEN_PUZZLES } from "./puzzles";
import { HYDROGEN_WALK } from "./walk";

/** What is on the cross-wire, in words. */
const wireWords = (s: HydrogenState) => {
  const r = onWire(s);
  return r
    ? t(r.order > 1 ? "lh.wire.again" : "lh.wire.on", {
        colour: t(`lh.colour.${colourName(r.wavelength)}`),
        k: r.order,
      })
    : t("lh.wire.none");
};

function Bench({ ctx }: { ctx: FigureContext<HydrogenState> }) {
  const { state: s, set } = ctx;
  const rays = useMemo(() => raysOf({ heavy: s.heavy, lines: s.lines }), [s.heavy, s.lines]);
  return (
    <Spectroscope
      rays={rays}
      angle={s.angle}
      reads={degrees(s.angle)}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("lh.figure.label", { a: degrees(s.angle), wire: wireWords(s) })}
      onSwing={(angle) => set({ ...s, angle: snap(angle, ANGLE) })}
    />
  );
}
function Inside({ ctx }: { ctx: FigureContext<HydrogenState> }) {
  const { state: s, hiding } = ctx;
  const rays = useMemo(() => raysOf({ heavy: s.heavy, lines: s.lines }), [s.heavy, s.lines]);
  const levels = useMemo(
    () => Array.from({ length: HIGHEST }, (_, i) => levelOf({ heavy: s.heavy }, i + 1)),
    [s.heavy],
  );
  const nm = wavelengthOf(s);
  return (
    <HydrogenInside
      rays={rays}
      angle={s.angle}
      levels={levels}
      from={s.from}
      to={s.to}
      seen={kindOf(nm) === "seen"}
      wavelength={nm}
      shown={Boolean(ctx.layers.levels)}
      paused={ctx.paused}
      still={ctx.still}
      words={{
        title: t("lh.in.title"),
        // d sin θ would give the grating away while it is the puzzle.
        reads: hiding
          ? `θ = ${degrees(s.angle)}`
          : t("lh.in.reads", { nm: nanometres(measured(s)) }),
        eyepiece: wireWords(s),
        levels: t("lh.in.levels"),
        jump: nanometres(nm),
        free: t("lh.in.free"),
      }}
      label={t("lh.in.label", {
        wire: wireWords(s),
        a: s.from,
        b: s.to,
        nm: nanometres(nm),
      })}
    />
  );
}

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const above = (to: number) => Array.from({ length: HIGHEST - to }, (_, i) => to + 1 + i);
const GRAPHS: readonly [Graph<HydrogenState>, ...Graph<HydrogenState>[]] = [
  {
    id: "spectrum",
    name: t("lh.graph.spectrum"),
    title: t("lh.graph.spectrum.title"),
    xLabel: t("lh.graph.spectrum.x"),
    yLabel: t("lh.graph.spectrum.y"),
    xMax: ANGLE.max,
    yMax: 110,
    line: (s) => corners(s).map((a) => [a, brightAt(s, a)] as const),
    point: (s) => [s.angle, brightAt(s, s.angle)],
    curve: (s) => `${s.lines} ${s.heavy}`,
    caption: () => t("lh.graph.spectrum.caption"),
    label: (s) => t("lh.graph.spectrum.label", { a: degrees(s.angle), wire: wireWords(s) }),
  },
  {
    id: "series",
    name: t("lh.graph.series"),
    title: t("lh.graph.series.title"),
    xLabel: t("lh.graph.series.x"),
    yLabel: t("lh.graph.series.y"),
    xMin: 1,
    xMax: HIGHEST + 1,
    xTicks: HIGHEST,
    yMax: (s) => topFor(lineOf(s, s.to + 1, s.to)),
    line: (s) => above(s.to).map((n) => [n, lineOf(s, n, s.to)] as const),
    point: (s) => [s.from, wavelengthOf(s)],
    curve: (s) => `${s.to} ${s.heavy}`,
    caption: () => t("lh.graph.series.caption"),
    label: (s) =>
      t("lh.graph.series.label", { a: s.from, b: s.to, nm: nanometres(wavelengthOf(s)) }),
  },
  {
    id: "straight",
    name: t("lh.graph.straight"),
    title: t("lh.graph.straight.title"),
    xLabel: t("lh.graph.straight.x"),
    yLabel: t("lh.graph.straight.y"),
    xMax: 0.3,
    yMax: (s) => topFor(perMetre(shortestOf(s))),
    // From the shortest wave of all, for an electron that comes from outside the atom.
    line: (s) => [
      [0, perMetre(shortestOf(s))],
      ...above(s.to)
        .reverse()
        .map((n) => [1 / n ** 2, perMetre(lineOf(s, n, s.to))] as const),
    ],
    point: (s) => [1 / s.from ** 2, perMetre(wavelengthOf(s))],
    curve: (s) => `${s.to} ${s.heavy}`,
    caption: () => t("lh.graph.straight.caption"),
    label: (s) =>
      t("lh.graph.series.label", { a: s.from, b: s.to, nm: nanometres(wavelengthOf(s)) }),
  },
];

// ---------- something to find ----------
const alike = (a: HydrogenState, b: HydrogenState, ...keys: (keyof HydrogenState)[]) =>
  keys.every((k) => a[k] === b[k]);

export const LIGHT_FROM_HYDROGEN: Simulation<HydrogenState> = {
  id: "light-from-hydrogen",
  name: t("lh.name"),
  subtitle: t("lh.on"),
  colour: "var(--pa-topic-modern)",
  question: t("lh.question"),
  lead: t("lh.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("lh.time"),
  controls: [
    {
      kind: "number",
      id: "angle",
      label: t("lh.angle"),
      unit: "°",
      unitName: t("lh.unit.degrees"),
      spec: ANGLE,
      note: wireWords,
      get: (s) => s.angle,
      set: (s, v) => ({ ...s, angle: snap(v, ANGLE) }),
    },
    {
      kind: "number",
      id: "from",
      label: t("lh.from"),
      unit: "",
      unitName: t("lh.unit.level"),
      spec: FROM,
      get: (s) => s.from,
      set: (s, v) => jumpFrom(s, snap(v, FROM)),
    },
    {
      kind: "number",
      id: "to",
      label: t("lh.to"),
      unit: "",
      unitName: t("lh.unit.level"),
      spec: TO,
      note: (s) =>
        t("lh.to.note", {
          e: electronvolts(energyOf(s)),
          kind: t(`lh.kind.${kindOf(wavelengthOf(s))}`),
        }),
      get: (s) => s.to,
      set: (s, v) => jumpTo(s, snap(v, TO)),
    },
    {
      kind: "choice",
      id: "grating",
      label: t("lh.grating"),
      options: GRATINGS.map((n) => ({ value: String(n), label: t("lh.grating.option", { n }) })),
      get: (s) => String(s.lines),
      set: (s, n) => ({ ...s, lines: Number(n) }),
    },
    {
      kind: "choice",
      id: "gas",
      label: t("lh.gas"),
      options: (["light", "heavy"] as const).map((value) => ({
        value,
        label: t(`lh.gas.${value}`),
      })),
      note: (s) => t(s.heavy ? "lh.gas.heavy.note" : "lh.gas.light.note"),
      get: (s) => (s.heavy ? "heavy" : "light"),
      set: (s, v) => ({ ...s, heavy: v === "heavy" }),
    },
  ],
  actions: [
    {
      id: "next",
      label: t("lh.next"),
      // On to the next line round, and from the last back to straight on.
      set: (s) => {
        const next = raysOf(s)
          .map((r) => snap(r.angle, ANGLE))
          .filter((a) => a > s.angle + 0.06 && a < ANGLE.max)
          .sort((a, b) => a - b)[0];
        return { ...s, angle: next ?? 0 };
      },
      said: wireWords,
    },
    {
      id: "straight",
      label: t("lh.straight"),
      set: (s) => ({ ...s, angle: 0 }),
      said: () => t("lh.straight.said"),
      off: (s) => s.angle === 0,
    },
  ],
  layers: [
    {
      id: "levels",
      label: t("lh.tool.levels"),
      on: true,
      tool: { icon: "ruler", does: t("lh.tool.levels.does") },
    },
    { id: "labels", label: t("lh.layer.labels"), on: false },
  ],
  legend: (["lamp", "collimator", "grating", "table", "telescope", "reader"] as const).map(
    (group, i) => ({ group, letter: "ABCDEF"[i]!, label: t(`lh.part.${group}`) }),
  ),
  watch: (s) => ({ value: wavelengthOf(s).toFixed(1), unit: t("lh.watch") }),
  happens: happensOf,
  puzzles: HYDROGEN_PUZZLES,
  readings: (s) => [
    { id: "angle", label: t("lh.read.angle"), value: degrees(s.angle) },
    { id: "measured", label: t("lh.read.measured"), value: nanometres(measured(s)) },
    { id: "energy", label: t("lh.read.energy"), value: electronvolts(energyOf(s)) },
    { id: "wavelength", label: t("lh.read.wavelength"), value: nanometres(wavelengthOf(s)) },
    {
      id: "level",
      label: t("lh.read.level", { n: s.from }),
      value: electronvolts(levelOf(s, s.from)),
    },
    { id: "lower", label: t("lh.read.level", { n: s.to }), value: electronvolts(levelOf(s, s.to)) },
    { id: "is", label: t("lh.read.is"), value: wireWords(s), status: true },
  ],
  graphs: GRAPHS,
  walk: HYDROGEN_WALK,
  prompts: [
    {
      id: "red",
      text: t("lh.try.red"),
      found: (s) => onWire(s)?.from === 3,
      why: (s) =>
        t("lh.try.red.why", { a: degrees(s.angle), nm: nanometres(onWire(s)?.wavelength ?? 0) }),
    },
    {
      id: "jump",
      text: t("lh.try.jump"),
      found: (s) => onWire(s)?.from === 4 && s.from === 4 && s.to === 2,
      why: (s) =>
        t("lh.try.jump.why", { e: electronvolts(energyOf(s)), nm: nanometres(wavelengthOf(s)) }),
    },
    {
      id: "unseen",
      text: t("lh.try.unseen"),
      found: (s) => s.to === 1,
      why: (s) => t("lh.try.unseen.why", { nm: nanometres(wavelengthOf(s)) }),
    },
    {
      id: "heavy",
      text: t("lh.try.heavy"),
      found: (s, before) =>
        s.heavy && before.some((b) => !b.heavy && alike(b, s, "angle", "lines", "from", "to")),
      why: (s) =>
        t("lh.try.heavy.why", {
          from: nanometres(lineOf({ heavy: false }, 3, 2)),
          to: nanometres(lineOf({ heavy: true }, 3, 2)),
          a: (
            angleOf(lineOf({ heavy: false }, 3, 2), s.lines) -
            angleOf(lineOf({ heavy: true }, 3, 2), s.lines)
          ).toFixed(3),
        }),
    },
  ],
  why: t("lh.why"),
  timeNote: t("lh.time"),
  hint: t("lh.hint"),
  readout: (s) => `${degrees(s.angle)}, ${s.from} → ${s.to}: ${nanometres(wavelengthOf(s))}`,
  encode: (s) => ({
    a: String(s.angle),
    n: String(s.lines),
    gas: s.heavy ? "heavy" : "light",
    from: String(s.from),
    to: String(s.to),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, otherwise: number) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : otherwise;
    };
    const from = snap(num("from", initial.from), FROM);
    return {
      angle: snap(num("a", initial.angle), ANGLE),
      lines: GRATINGS.find((n) => n === num("n", 0)) ?? initial.lines,
      heavy: p.get("gas") === "heavy",
      from,
      to: Math.min(snap(num("to", initial.to), TO), from - 1),
    };
  },
  same: (a, b) => alike(a, b, "angle", "lines", "heavy", "from", "to"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** The light of hydrogen through a spectroscope, and the levels it comes from. */
export function LightFromHydrogen() {
  return <SimulationScreen sim={LIGHT_FROM_HYDROGEN} />;
}
