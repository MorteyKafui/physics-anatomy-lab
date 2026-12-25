"use client";

import { PhotoFigure, PhotoInside } from "@pa/apparatus/photoelectric-effect";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/photoelectric-effect";
import { useMemo } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, NumberControl, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  collectorOf,
  currentOf,
  dialOf,
  electronvolts,
  fliersOf,
  formulaStops,
  frees,
  frequencyOf,
  INITIAL,
  isOf,
  leftOf,
  lightOf,
  nanoamps,
  photonOf,
  photonsOf,
  PLATES,
  POWER,
  reads0,
  stopsAt,
  thresholdOf,
  volts,
  VOLTS,
  voltsOf,
  WAVELENGTH,
  wavelengthOf,
  WORK,
  workOf,
  type Metal,
  type PhotoState,
} from "./model";
import { PHOTO_PUZZLES } from "./puzzles";
import { PHOTO_WALK } from "./walk";

function Bench({ ctx }: { ctx: FigureContext<PhotoState> }) {
  const { state: s, set } = ctx;
  return (
    <PhotoFigure
      wavelength={s.wavelength}
      bright={s.power / POWER.max}
      plate={s.plate}
      collector={collectorOf(s)}
      volts={volts(s.volts)}
      dial={dialOf(s.volts)}
      current={nanoamps(currentOf(s))}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("pe.figure.label", {
        light: t(`pe.light.${lightOf(s.wavelength)}`),
        v: volts(s.volts),
        i: nanoamps(currentOf(s)),
      })}
      onDial={(dial) => set({ ...s, volts: snap(voltsOf(dial), VOLTS) })}
    />
  );
}
function Inside({ ctx }: { ctx: FigureContext<PhotoState> }) {
  const { state: s, hiding } = ctx;
  const fliers = useMemo(() => fliersOf(s), [s]);
  const photon = electronvolts(photonOf(s));
  return (
    <PhotoInside
      wavelength={s.wavelength}
      photons={photonsOf(s)}
      fliers={fliers}
      plate={s.plate}
      collector={collectorOf(s)}
      // While the metal is a puzzle, only the photon's energy is known.
      photon={photonOf(s)}
      out={hiding ? 0 : workOf(s)}
      left={hiding ? 0 : leftOf(s)}
      shown={Boolean(ctx.layers.electrons)}
      paused={ctx.paused}
      still={ctx.still}
      reads={t("pe.in.reads", { v: volts(s.volts), i: nanoamps(currentOf(s)) })}
      words={{
        title: t("pe.in.title"),
        photon: t("pe.in.photon", { e: photon }),
        electron: t("pe.in.electron"),
        out: hiding ? "" : t("pe.in.out", { e: electronvolts(workOf(s)) }),
        left: hiding ? "" : t("pe.in.left", { e: electronvolts(leftOf(s)) }),
        short: t("pe.in.short", { e: electronvolts(workOf(s)) }),
        collector: t("pe.in.collector"),
        plate: t("pe.in.plate"),
      }}
      label={t("pe.in.label", { is: t(`pe.is.${isOf(s)}`) })}
    />
  );
}

// ---------- controls ----------
type Numbered = "wavelength" | "power" | "volts";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  wavelength: WAVELENGTH,
  power: POWER,
  volts: VOLTS,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  note?: (s: PhotoState) => string,
): NumberControl<PhotoState> => ({
  kind: "number",
  id,
  label: t(`pe.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  ...(note && { note }),
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
});

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const steps = (from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const LOWEST = frequencyOf(WAVELENGTH.max);
const HIGHEST = frequencyOf(WAVELENGTH.min);
/** The stopping voltage, and nothing where no electron comes out to be stopped. */
const stops = (s: PhotoState) => (frees(s) ? stopsAt(s) : 0);
const GRAPHS: readonly [Graph<PhotoState>, ...Graph<PhotoState>[]] = [
  {
    id: "volts",
    name: t("pe.graph.volts"),
    title: t("pe.graph.volts.title"),
    xLabel: t("pe.graph.volts.x"),
    yLabel: t("pe.graph.y"),
    xMin: VOLTS.min,
    xMax: VOLTS.max,
    yMax: (s) => topFor(currentOf({ ...s, volts: VOLTS.max })),
    line: (s) => steps(VOLTS.min, VOLTS.max, 200).map((v) => [v, currentOf({ ...s, volts: v })]),
    point: (s) => [s.volts, currentOf(s)],
    curve: (s) => `${s.wavelength} ${s.power} ${workOf(s)} ${s.collector}`,
    caption: (s) => t(frees(s) ? "pe.graph.volts.caption" : "pe.graph.none"),
    label: (s) => t("pe.graph.volts.label", { v: volts(s.volts), i: nanoamps(currentOf(s)) }),
  },
  {
    id: "power",
    name: t("pe.graph.power"),
    title: t("pe.graph.power.title"),
    xLabel: t("pe.graph.power.x"),
    yLabel: t("pe.graph.y"),
    xMax: POWER.max,
    yMax: (s) => topFor(currentOf({ ...s, power: POWER.max })),
    line: (s) => [
      [0, 0],
      [POWER.max, currentOf({ ...s, power: POWER.max })],
    ],
    point: (s) => [s.power, currentOf(s)],
    curve: (s) => `${s.wavelength} ${s.volts} ${workOf(s)} ${s.collector}`,
    caption: (s) => t(frees(s) ? "pe.graph.power.caption" : "pe.graph.none"),
    label: (s) => t("pe.graph.power.label", { p: s.power.toFixed(1), i: nanoamps(currentOf(s)) }),
  },
  {
    id: "stops",
    name: t("pe.graph.stops"),
    title: t("pe.graph.stops.title"),
    xLabel: t("pe.graph.stops.x"),
    yLabel: t("pe.graph.stops.y"),
    xMin: 4,
    xMax: 17,
    yMax: 5,
    yMin: (s) => (s.collector === "copper" ? -3 : 0),
    line: (s) => {
      const edge = Math.max(LOWEST, frequencyOf(thresholdOf(s)));
      const at = (f: number) => stops({ ...s, wavelength: wavelengthOf(f) });
      return [
        [LOWEST, 0],
        [edge, 0],
        [edge + 1e-6, at(edge + 1e-6)],
        [HIGHEST, at(HIGHEST)],
      ];
    },
    point: (s) => [frequencyOf(s.wavelength), stops(s)],
    curve: (s) => `${workOf(s)} ${s.collector}`,
    caption: () => t("pe.graph.stops.caption"),
    label: (s) =>
      t("pe.graph.stops.label", {
        f: frequencyOf(s.wavelength).toFixed(1),
        v: volts(stops(s)),
      }),
  },
];

// ---------- something to find ----------
const alike = (a: PhotoState, b: PhotoState, ...keys: (keyof PhotoState)[]) =>
  keys.every((k) => a[k] === b[k]);
const encode = (s: PhotoState): Record<string, string> => ({
  w: String(s.wavelength),
  p: String(s.power),
  v: String(s.volts),
  plate: s.plate,
  to: s.collector,
});

export const PHOTOELECTRIC_EFFECT: Simulation<PhotoState> = {
  id: "photoelectric-effect",
  name: t("pe.name"),
  subtitle: t("pe.on"),
  colour: "var(--pa-topic-modern)",
  question: t("pe.question"),
  lead: t("pe.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("pe.time"),
  controls: [
    number("wavelength", "nm", t("pe.unit.nm"), (s) =>
      t("pe.wavelength.note", {
        light: t(`pe.light.${lightOf(s.wavelength)}`),
        e: electronvolts(photonOf(s)),
      }),
    ),
    number("power", "mW", t("pe.unit.mw")),
    number("volts", "V", t("pe.unit.v"), (s) =>
      t(s.volts < 0 ? "pe.volts.back" : s.volts > 0 ? "pe.volts.on" : "pe.volts.none"),
    ),
    {
      kind: "choice",
      id: "plate",
      label: t("pe.plate"),
      long: true,
      options: PLATES.map((value) => ({
        value,
        label: t(`pe.plate.${value}`, { w: WORK[value].toFixed(2) }),
      })),
      get: (s) => s.plate,
      set: (s, plate) => ({ ...s, plate: plate as Metal }),
    },
    {
      kind: "choice",
      id: "collector",
      label: t("pe.collector"),
      options: (["same", "copper"] as const).map((value) => ({
        value,
        label: t(`pe.collector.${value}`),
      })),
      get: (s) => s.collector,
      set: (s, v) => ({ ...s, collector: v as PhotoState["collector"] }),
    },
  ],
  actions: [
    {
      id: "lamp",
      label: (s) => t(s.power === 0 ? "pe.lamp.on" : "pe.lamp.off"),
      set: (s) => ({ ...s, power: s.power === 0 ? INITIAL.power : 0 }),
      said: (s) => t(`pe.is.${isOf(s)}`),
    },
  ],
  layers: [
    {
      id: "electrons",
      label: t("pe.tool.electrons"),
      on: true,
      tool: { icon: "waves", does: t("pe.tool.electrons.does") },
    },
    { id: "labels", label: t("pe.layer.labels"), on: false },
  ],
  legend: (["lamp", "tube", "plate", "collector", "supply", "meter"] as const).map((group, i) => ({
    group,
    letter: "ABCDEF"[i]!,
    label: t(`pe.part.${group}`),
  })),
  watch: (s) => ({ value: currentOf(s).toFixed(1), unit: t("pe.watch") }),
  happens: happensOf,
  puzzles: PHOTO_PUZZLES,
  readings: (s) => [
    { id: "current", label: t("pe.read.current"), value: nanoamps(currentOf(s)) },
    { id: "photon", label: t("pe.read.photon"), value: electronvolts(photonOf(s)) },
    { id: "work", label: t("pe.read.work"), value: electronvolts(workOf(s)) },
    {
      id: "left",
      label: t("pe.read.left"),
      value: frees(s) ? electronvolts(leftOf(s)) : t("pe.none"),
    },
    { id: "stops", label: t("pe.read.stops"), value: frees(s) ? volts(stopsAt(s)) : t("pe.none") },
    {
      id: "formula",
      label: t("pe.read.formula"),
      value: frees(s) ? volts(formulaStops(s)) : t("pe.none"),
    },
    { id: "threshold", label: t("pe.read.threshold"), value: `${thresholdOf(s).toFixed(0)} nm` },
    { id: "is", label: t("pe.read.is"), value: t(`pe.is.${isOf(s)}`), status: true },
  ],
  graphs: GRAPHS,
  walk: PHOTO_WALK,
  prompts: [
    {
      id: "free",
      text: t("pe.try.free"),
      found: (s) => s.power > 0 && frees(s),
      why: (s) =>
        t("pe.try.free.why", {
          e: electronvolts(photonOf(s)),
          w: electronvolts(workOf(s)),
          nm: thresholdOf(s).toFixed(0),
        }),
    },
    {
      id: "bright",
      text: t("pe.try.bright"),
      found: (s) => s.power === POWER.max && !frees(s),
      why: () => t("pe.try.bright.why"),
    },
    {
      id: "stop",
      text: t("pe.try.stop"),
      found: (s) =>
        s.power > 0 &&
        frees(s) &&
        s.volts < 0 &&
        reads0(s) &&
        Math.abs(s.volts + stopsAt(s)) < 0.12,
      why: (s) => t("pe.try.stop.why", { v: volts(s.volts), e: electronvolts(leftOf(s)) }),
    },
    {
      id: "same",
      text: t("pe.try.same"),
      found: (s, before) =>
        s.volts < 0 &&
        reads0(s) &&
        frees(s) &&
        before.some(
          (b) =>
            alike(b, s, "wavelength", "volts", "plate", "collector") &&
            b.power > 0 &&
            s.power >= 2 * b.power &&
            Math.abs(b.volts + stopsAt(b)) < 0.12,
        ),
      why: () => t("pe.try.same.why"),
    },
  ],
  why: t("pe.why"),
  timeNote: t("pe.time"),
  hint: t("pe.hint"),
  readout: (s) =>
    `${s.wavelength} nm, ${s.power.toFixed(1)} mW, ${volts(s.volts)}: ${nanoamps(currentOf(s))}`,
  encode,
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, id: Numbered) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
    };
    return {
      ...initial,
      wavelength: num("w", "wavelength"),
      power: num("p", "power"),
      volts: num("v", "volts"),
      plate: PLATES.find((x) => x === p.get("plate")) ?? initial.plate,
      collector: p.get("to") === "copper" ? "copper" : "same",
    };
  },
  same: (a, b) => alike(a, b, "wavelength", "power", "volts", "plate", "collector", "secret"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** Light on a metal in a vacuum tube, and the electrons it sets free. */
export function PhotoelectricEffect() {
  return <SimulationScreen sim={PHOTOELECTRIC_EFFECT} />;
}
