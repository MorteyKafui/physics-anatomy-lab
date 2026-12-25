"use client";

import { BeamFigure, BeamInside, type Supply } from "@pa/apparatus/electron-beam";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electron-beam";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, NumberControl, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  amps,
  balanceOf,
  CURRENT,
  dialOf,
  electricOf,
  fromDial,
  GUN,
  INITIAL,
  isOf,
  kilovolts,
  magneticOf,
  millimetres,
  millitesla,
  pathOf,
  PLATES,
  pushesOf,
  radiusOf,
  riseOf,
  speedOf,
  speedText,
  straightSpeed,
  tenMillions,
  type BeamState,
} from "./model";
import { BEAM_PUZZLES } from "./puzzles";
import { BEAM_WALK } from "./walk";

const SPECS: Readonly<Record<Supply, NumberSpec>> = {
  gun: GUN,
  plates: PLATES,
  current: CURRENT,
};
/** The strongest push there is to draw, N. */
const MOST = pushesOf({ gun: GUN.max, plates: PLATES.max, current: CURRENT.max });
const STRONGEST = Math.max(MOST.electric, MOST.magnetic);

function Bench({ ctx }: { ctx: FigureContext<BeamState> }) {
  const { state: s, set, hiding } = ctx;
  return (
    <BeamFigure
      path={pathOf(s).points}
      shows={{
        gun: hiding ? "? kV" : kilovolts(s.gun, 1),
        plates: kilovolts(s.plates),
        current: amps(s.current),
      }}
      // Its pointer would say it too.
      dials={{
        gun: hiding ? 0.5 : dialOf(s, "gun"),
        plates: dialOf(s, "plates"),
        current: dialOf(s, "current"),
      }}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("eb.figure.label", { is: t(`eb.is.${isOf(s)}`), y: millimetres(riseOf(s)) })}
      onDial={(supply, dial) => {
        if (hiding && supply === "gun") return;
        set({ ...s, [supply]: snap(fromDial(supply, dial), SPECS[supply]) });
      }}
    />
  );
}
function Inside({ ctx }: { ctx: FigureContext<BeamState> }) {
  const { state: s, hiding } = ctx;
  const push = pushesOf(s);
  const y = millimetres(riseOf(s));
  return (
    <BeamInside
      path={pathOf(s).points}
      electric={push.electric / STRONGEST}
      magnetic={push.magnetic / STRONGEST}
      fields={Boolean(ctx.layers.fields)}
      paused={ctx.paused}
      still={ctx.still}
      reads={
        hiding ? t("eb.in.reads.hidden", { y }) : t("eb.in.reads", { v: speedText(speedOf(s)), y })
      }
      words={{
        title: t("eb.in.title"),
        electric: t("eb.in.electric"),
        magnetic: t("eb.in.magnetic"),
        square: t("eb.in.square"),
      }}
      label={t("eb.in.label", { is: t(`eb.is.${isOf(s)}`) })}
    />
  );
}

// ---------- controls ----------
const number = (
  id: Supply,
  unit: string,
  unitName: string,
  note: (s: BeamState) => string,
): NumberControl<BeamState> => ({
  kind: "number",
  id,
  label: t(`eb.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  note,
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
});

// ---------- graphs ----------
const across = (spec: NumberSpec, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => spec.min + ((spec.max - spec.min) * i) / n);
const against = (id: "plates" | "current", rest: (s: BeamState) => string): Graph<BeamState> => ({
  id,
  name: t(`eb.graph.${id}`),
  title: t(`eb.graph.${id}.title`),
  xLabel: t(`eb.graph.${id}.x`),
  yLabel: t("eb.graph.y"),
  xMin: SPECS[id].min,
  xMax: SPECS[id].max,
  yMax: 30,
  yMin: () => -30,
  line: (s) => across(SPECS[id], 80).map((v) => [v, riseOf({ ...s, [id]: v })] as const),
  point: (s) => [s[id], riseOf(s)],
  curve: rest,
  caption: () => t(`eb.graph.${id}.caption`),
  label: (s) => t("eb.graph.label", { y: millimetres(riseOf(s)) }),
});
const GRAPHS: readonly [Graph<BeamState>, ...Graph<BeamState>[]] = [
  against("plates", (s) => `${s.gun} ${s.current}`),
  against("current", (s) => `${s.gun} ${s.plates}`),
  {
    id: "speed",
    name: t("eb.graph.speed"),
    title: t("eb.graph.speed.title"),
    xLabel: t("eb.graph.speed.x"),
    yLabel: t("eb.graph.speed.y"),
    xMax: GUN.max,
    yMax: 5,
    line: () =>
      Array.from({ length: 51 }, (_, i) => {
        const gun = i / 10;
        return [gun, speedOf({ ...INITIAL, gun }) / 1e7] as const;
      }),
    point: (s) => [s.gun, speedOf(s) / 1e7],
    curve: () => "gun",
    caption: () => t("eb.graph.speed.caption"),
    label: (s) => t("eb.graph.speed.label", { v: kilovolts(s.gun, 1), s: speedText(speedOf(s)) }),
  },
];

// ---------- something to find ----------
const alike = (a: BeamState, b: BeamState, ...keys: (keyof BeamState)[]) =>
  keys.every((k) => a[k] === b[k]);
/** The same fields with a gun half as strong, before this. */
const slower = (s: BeamState, before: readonly BeamState[]) =>
  s.current === 0 && s.plates !== 0 && !pathOf(s).stopped
    ? before.findLast(
        (b) =>
          alike(b, s, "plates", "current") &&
          Math.abs(s.gun - 2 * b.gun) < 1e-9 &&
          !pathOf(b).stopped,
      )
    : undefined;

export const ELECTRON_BEAM: Simulation<BeamState> = {
  id: "electron-beam",
  name: t("eb.name"),
  subtitle: t("eb.on"),
  colour: "var(--pa-topic-modern)",
  question: t("eb.question"),
  lead: t("eb.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("eb.time"),
  controls: [
    number("gun", "kV", t("eb.unit.kv"), (s) =>
      t("eb.gun.note", {
        v: speedText(speedOf(s)),
        p: ((speedOf(s) / 299792458) * 100).toFixed(0),
      }),
    ),
    number("plates", "kV", t("eb.unit.kv"), (s) =>
      t("eb.plates.note", { e: (electricOf(s) / 1e3).toFixed(1).replace("-", "−") }),
    ),
    number("current", "A", t("eb.unit.a"), (s) =>
      t("eb.current.note", { b: millitesla(magneticOf(s)) }),
    ),
  ],
  actions: [
    {
      id: "off",
      label: (s) => t(s.plates === 0 && s.current === 0 ? "eb.fields.on" : "eb.fields.off"),
      set: (s) =>
        s.plates === 0 && s.current === 0
          ? { ...s, plates: INITIAL.plates, current: 0 }
          : { ...s, plates: 0, current: 0 },
      said: (s) => t(`eb.is.${isOf(s)}`),
    },
  ],
  layers: [
    {
      id: "fields",
      label: t("eb.tool.fields"),
      on: true,
      tool: { icon: "waves", does: t("eb.tool.fields.does") },
    },
    { id: "labels", label: t("eb.layer.labels"), on: false },
  ],
  legend: (["tube", "screen", "coils", "gun", "plates", "current"] as const).map((group, i) => ({
    group,
    letter: "ABCDEF"[i]!,
    label: t(`eb.part.${group}`),
  })),
  watch: (s) => ({ value: tenMillions(speedOf(s)), unit: t("eb.watch") }),
  happens: happensOf,
  puzzles: BEAM_PUZZLES,
  readings: (s) => {
    const [radius, straight] = [radiusOf(s), straightSpeed(s)];
    return [
      { id: "speed", label: t("eb.read.speed"), value: speedText(speedOf(s)) },
      {
        id: "electric",
        label: t("eb.read.electric"),
        value: `${(electricOf(s) / 1e3).toFixed(1).replace("-", "−")} kV/m`,
      },
      { id: "magnetic", label: t("eb.read.magnetic"), value: millitesla(magneticOf(s)) },
      {
        id: "radius",
        label: t("eb.read.radius"),
        value: Number.isFinite(radius) ? `${(radius * 100).toFixed(1)} cm` : t("eb.way.none"),
      },
      {
        id: "straight",
        label: t("eb.read.straight"),
        value: straight > 0 ? speedText(straight) : t("eb.read.straight.none"),
      },
      { id: "balance", label: t("eb.read.balance"), value: kilovolts(balanceOf(s)) },
      { id: "rise", label: t("eb.read.rise"), value: millimetres(riseOf(s)) },
      { id: "is", label: t("eb.read.is"), value: t(`eb.is.${isOf(s)}`), status: true },
    ];
  },
  graphs: GRAPHS,
  walk: BEAM_WALK,
  prompts: [
    {
      id: "double",
      text: t("eb.try.double"),
      found: (s, before) => slower(s, before) !== undefined,
      why: (s, before) =>
        t("eb.try.double.why", {
          from: millimetres(riseOf(slower(s, before) ?? s)),
          to: millimetres(riseOf(s)),
        }),
    },
    {
      id: "circle",
      text: t("eb.try.circle"),
      found: (s) => s.plates === 0 && Math.abs(s.current) >= 0.1,
      why: (s) => t("eb.try.circle.why", { r: (radiusOf(s) * 100).toFixed(0) }),
    },
    {
      id: "balance",
      text: t("eb.try.balance"),
      found: (s) => Math.abs(s.plates) >= 0.4 && isOf(s) === "balanced",
      why: (s) =>
        t("eb.try.balance.why", { s: speedText(straightSpeed(s)), v: speedText(speedOf(s)) }),
    },
    {
      id: "sort",
      text: t("eb.try.sort"),
      found: (s, before) =>
        before.some(
          (b) =>
            alike(b, s, "plates", "current") &&
            Math.abs(b.gun - s.gun) >= 0.5 &&
            isOf(b) === "balanced",
        ) && Math.abs(riseOf(s)) > 1,
      why: (s) => t(speedOf(s) > straightSpeed(s) ? "eb.try.sort.fast" : "eb.try.sort.slow"),
    },
  ],
  why: t("eb.why"),
  timeNote: t("eb.time"),
  hint: t("eb.hint"),
  readout: (s) =>
    `${kilovolts(s.gun, 1)}, ${kilovolts(s.plates)}, ${amps(s.current)}: ${millimetres(riseOf(s))}`,
  encode: (s) => ({ gun: String(s.gun), v: String(s.plates), i: String(s.current) }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, id: Supply) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
    };
    return { gun: num("gun", "gun"), plates: num("v", "plates"), current: num("i", "current") };
  },
  same: (a, b) => alike(a, b, "gun", "plates", "current"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** A beam of electrons between two plates and two coils. */
export function ElectronBeam() {
  return <SimulationScreen sim={ELECTRON_BEAM} />;
}
