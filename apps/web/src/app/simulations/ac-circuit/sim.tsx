"use client";

import {
  AcFigure,
  AcInside,
  hasCan,
  hasCoil,
  SCREEN,
  type AcInsideMoment,
} from "@pa/apparatus/ac-circuit";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ac-circuit";
import { useCallback, useMemo } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type {
  FigureContext,
  Graph,
  NumberControl,
  Reading,
  Run,
  Simulation,
} from "../_screen/types";
import { happensOf } from "./happens";
import {
  allOhms,
  answerOf,
  cycle,
  dialOf,
  FARADS,
  HENRIES,
  HERTZ,
  hertzOf,
  INITIAL,
  lagOf,
  milliamps,
  momentOf,
  mostCurrent,
  OHMS,
  ohmsText,
  ownOhms,
  PARTS,
  stepOf,
  sweep,
  tunedOf,
  VOLTS,
  volts,
  type AcState,
  type Parts,
} from "./model";
import { AC_PUZZLES } from "./puzzles";
import { AC_WALK } from "./walk";

const stepWords = (s: AcState) => t(`ac.step.${stepOf(s)}`, { d: Math.abs(Math.round(lagOf(s))) });

function Bench({ ctx }: { ctx: FigureContext<AcState> }) {
  const { state: s, set } = ctx;
  const a = answerOf(s);
  /** A cathode ray draws the same picture again and again, so what it shows does not move. */
  const across = (share: number) => share * SCREEN.across * SCREEN.msEach;
  return (
    <AcFigure
      parts={s.parts}
      hertz={`${s.hertz} Hz`}
      volts={`${s.volts} V`}
      amps={milliamps(a.current)}
      dial={dialOf(s.hertz)}
      supply={(share) => momentOf(s, across(share)).supply}
      resistor={(share) => momentOf(s, across(share)).resistor}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("ac.figure.label", { f: s.hertz, i: milliamps(a.current), step: stepWords(s) })}
      onDial={(dial) => set({ ...s, hertz: snap(hertzOf(dial), HERTZ) })}
    />
  );
}

function Inside({ ctx }: { ctx: FigureContext<AcState> }) {
  const { state: s, clock, hiding } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const { arrows, flow } = useMemo(() => {
    const a = answerOf(s);
    const own = hasCoil(s.parts) ? ownOhms(s.henries) : 0;
    return {
      arrows: {
        supply: { size: s.volts, ahead: 0 },
        resistor: { size: a.resistorVolts, ahead: -a.phase },
        coil: { size: a.coilVolts, ahead: Math.atan2(a.coilReactance, own) - a.phase },
        capacitor: { size: a.capacitorVolts, ahead: -Math.PI / 2 - a.phase },
      },
      flow: (a.current * allOhms(s)) / s.volts,
    };
  }, [s]);
  const moment = useCallback((): AcInsideMoment => {
    const ms = clock.mode === "held" ? 0 : clock.time;
    const m = momentOf(s, ms);
    const turn = (2 * Math.PI * ms) / cycle(s);
    const behind = turn - answerOf(s).phase;
    return {
      turn,
      charge: -Math.cos(behind),
      current: Math.sin(behind),
      reads: `V = ${volts(m.supply)}, I = ${milliamps(m.current).replace("-", "−").replace("−0 ", "0 ")}`,
    };
  }, [s, clock]);
  return (
    <AcInside
      parts={s.parts}
      arrows={arrows}
      flow={flow}
      moves={Boolean(ctx.layers.flow)}
      values={{
        resistor: `${s.ohms} Ω`,
        coil: `${s.henries} mH`,
        capacitor: hiding ? "?" : `${s.farads} µF`,
      }}
      hear={hear}
      moment={moment}
      words={{
        title: t("ac.in.title"),
        supply: t("ac.in.supply"),
        resistor: t("ac.in.resistor"),
        coil: t("ac.in.coil"),
        capacitor: t("ac.in.capacitor"),
        slow: t("ac.in.slow"),
      }}
      label={t("ac.in.label", { step: stepWords(s) })}
    />
  );
}

// ---------- controls ----------
type Numbered = "hertz" | "ohms" | "henries" | "farads" | "volts";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  hertz: HERTZ,
  ohms: OHMS,
  henries: HENRIES,
  farads: FARADS,
  volts: VOLTS,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  more: Partial<NumberControl<AcState>> = {},
): NumberControl<AcState> => ({
  kind: "number",
  id,
  label: t(`ac.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
  ...more,
});

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const curve = (s: AcState) =>
  [s.parts, s.ohms, hasCoil(s.parts) && s.henries, hasCan(s.parts) && s.farads].join(" ");
const against = (
  id: "current" | "impedance" | "lag",
  value: (s: AcState) => number,
  rest: Pick<Graph<AcState>, "yMax"> & Partial<Graph<AcState>>,
): Graph<AcState> => ({
  id,
  name: t(`ac.graph.${id}`),
  title: t(`ac.graph.${id}.title`),
  xLabel: t("ac.graph.x"),
  yLabel: t(`ac.graph.${id}.y`),
  xMax: HERTZ.max,
  line: (s) => sweep(s).map((hertz) => [hertz, value({ ...s, hertz })] as const),
  point: (s) => [s.hertz, value(s)],
  curve,
  caption: (s) => t(`ac.graph.${id}.${s.parts}`),
  label: (s) =>
    t("ac.graph.label", { f: s.hertz, i: milliamps(answerOf(s).current), step: stepWords(s) }),
  ...rest,
});
const GRAPHS: readonly [Graph<AcState>, ...Graph<AcState>[]] = [
  against("current", (s) => answerOf(s).current * 1e3, {
    yMax: (s) => topFor(mostCurrent(s) * 1e3),
    curve: (s) => `${curve(s)} ${s.volts}`,
  }),
  against("impedance", (s) => answerOf(s).impedance, {
    yMax: (s) =>
      topFor(
        Math.max(...[HERTZ.min, HERTZ.max].map((hertz) => answerOf({ ...s, hertz }).impedance)),
      ),
  }),
  against("lag", lagOf, { yMax: 90, yMin: () => -90 }),
];

const RUN: Run<AcState> = {
  release: t("ac.run.release"),
  hold: t("ac.run.hold"),
  said: t("ac.run.said"),
  step: 0.25,
  span: (s) => 3 * cycle(s),
  time: {
    unit: "ms",
    axis: t("ac.time.axis"),
    rates: [
      { rate: 2, label: t("ac.rate.slow") },
      { rate: 10, label: t("ac.rate.less") },
    ],
  },
  tracks: [
    {
      id: "step",
      name: t("ac.track.step"),
      title: t("ac.track.step.title"),
      yLabel: t("ac.track.y"),
      lines: [
        { name: t("ac.track.supply"), at: (s, ms) => momentOf(s, ms).supply },
        { name: t("ac.track.resistor"), at: (s, ms) => momentOf(s, ms).resistor },
      ],
      range: (s) => [-1, 1].map((k) => k * topFor(s.volts * Math.SQRT2)) as [number, number],
      label: (s) => t("ac.track.step.label", { step: stepWords(s) }),
    },
    {
      id: "pair",
      name: t("ac.track.pair"),
      title: t("ac.track.pair.title"),
      yLabel: t("ac.track.y"),
      lines: [
        { name: t("ac.track.coil"), at: (s, ms) => momentOf(s, ms).coil },
        { name: t("ac.track.capacitor"), at: (s, ms) => momentOf(s, ms).capacitor },
      ],
      range: (s) => {
        const a = answerOf(s);
        const top = topFor(Math.max(1, a.coilVolts, a.capacitorVolts) * Math.SQRT2);
        return [-top, top];
      },
      label: () => t("ac.track.pair.label"),
    },
  ],
};

// ---------- something to find ----------
const alike = (a: AcState, b: AcState, ...keys: (keyof AcState)[]) =>
  keys.every((k) => a[k] === b[k]);
const slower = (s: AcState, before: readonly AcState[]) =>
  s.parts === "capacitor"
    ? before.findLast((b) => alike(b, s, "parts", "volts", "ohms", "farads") && b.hertz < s.hertz)
    : undefined;

const encode = (s: AcState): Record<string, string> => ({
  in: s.parts,
  f: String(s.hertz),
  r: String(s.ohms),
  l: String(s.henries),
  c: String(s.farads),
  v: String(s.volts),
});

export const AC_CIRCUIT: Simulation<AcState> = {
  id: "ac-circuit",
  name: t("ac.name"),
  subtitle: t("ac.on"),
  colour: "var(--pa-topic-electricity)",
  question: t("ac.question"),
  lead: t("ac.lead"),
  initial: INITIAL,
  rate: 2,
  run: RUN,
  controls: [
    number("hertz", "Hz", t("ac.unit.hz")),
    {
      kind: "choice",
      id: "parts",
      label: t("ac.parts"),
      long: true,
      options: PARTS.map((value) => ({ value, label: t(`ac.parts.${value}`) })),
      get: (s) => s.parts,
      set: (s, parts) => ({ ...s, parts: parts as Parts }),
    },
    number("ohms", "Ω", t("ac.unit.ohm")),
    number("henries", "mH", t("ac.unit.mh"), {
      when: (s) => hasCoil(s.parts),
      note: (s) => t("ac.henries.note", { r: ownOhms(s.henries).toFixed(1) }),
    }),
    number("farads", "µF", t("ac.unit.uf"), { when: (s) => hasCan(s.parts) }),
    number("volts", "V", t("ac.unit.v"), {
      note: (s) => t("ac.volts.note", { p: (s.volts * Math.SQRT2).toFixed(1) }),
    }),
  ],
  actions: [],
  layers: [
    {
      id: "flow",
      label: t("ac.tool.charge"),
      on: true,
      tool: { icon: "waves", does: t("ac.tool.charge.does") },
    },
    { id: "labels", label: t("ac.layer.labels"), on: false },
  ],
  legend: (["supply", "resistor", "coil", "can", "ammeter", "scope"] as const).map((group, i) => ({
    group,
    letter: "ABCDEF"[i]!,
    label: t(`ac.part.${group}`),
  })),
  watch: (s) => ({ value: (answerOf(s).current * 1e3).toFixed(0), unit: t("ac.watch") }),
  happens: happensOf,
  puzzles: AC_PUZZLES,
  readings: (s): readonly Reading[] => {
    const a = answerOf(s);
    return [
      { id: "current", label: t("ac.read.current"), value: milliamps(a.current) },
      { id: "impedance", label: t("ac.read.impedance"), value: ohmsText(a.impedance) },
      { id: "coil", label: t("ac.read.coil"), value: ohmsText(a.coilReactance) },
      { id: "capacitor", label: t("ac.read.capacitor"), value: ohmsText(a.capacitorReactance) },
      { id: "resistor-volts", label: t("ac.read.volts.resistor"), value: volts(a.resistorVolts) },
      { id: "coil-volts", label: t("ac.read.volts.coil"), value: volts(a.coilVolts) },
      {
        id: "capacitor-volts",
        label: t("ac.read.volts.capacitor"),
        value: volts(a.capacitorVolts),
      },
      {
        id: "tuned",
        label: t("ac.read.tuned"),
        value: s.parts === "all" ? `${tunedOf(s).toFixed(1)} Hz` : t("ac.read.tuned.none"),
      },
      { id: "step", label: t("ac.read.step"), value: stepWords(s), status: true },
    ];
  },
  graphs: GRAPHS,
  walk: AC_WALK,
  prompts: [
    {
      id: "tune",
      text: t("ac.try.tune"),
      found: (s) => Math.abs(s.hertz - tunedOf(s)) <= 1.5,
      why: (s) =>
        t("ac.try.tune.why", {
          f: s.hertz,
          i: milliamps(answerOf(s).current),
          r: allOhms(s).toFixed(1),
        }),
    },
    {
      id: "five",
      text: t("ac.try.five"),
      found: (s) => s.parts === "all" && answerOf(s).capacitorVolts > 5 * s.volts,
      why: (s) => t("ac.try.five.why", { v: volts(answerOf(s).capacitorVolts), s: s.volts }),
    },
    {
      id: "late",
      text: t("ac.try.late"),
      found: (s) => s.parts === "coil",
      why: (s) => t("ac.try.late.why", { d: Math.round(lagOf(s)) }),
    },
    {
      id: "early",
      text: t("ac.try.early"),
      found: (s, before) => slower(s, before) !== undefined,
      why: (s, before) =>
        t("ac.try.early.why", {
          from: milliamps(answerOf(slower(s, before) ?? s).current),
          to: milliamps(answerOf(s).current),
        }),
    },
  ],
  why: t("ac.why"),
  timeNote: t("ac.time.note"),
  hint: t("ac.hint"),
  readout: (s) =>
    `${s.hertz} Hz, ${s.ohms} Ω${hasCoil(s.parts) ? `, ${s.henries} mH` : ""}${hasCan(s.parts) ? `, ${s.farads} µF` : ""}: ${milliamps(answerOf(s).current)}`,
  encode,
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, id: Numbered) => {
      const raw = p.get(key);
      const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
    };
    return {
      parts: PARTS.find((x) => x === p.get("in")) ?? initial.parts,
      hertz: num("f", "hertz"),
      ohms: num("r", "ohms"),
      henries: num("l", "henries"),
      farads: num("c", "farads"),
      volts: num("v", "volts"),
    };
  },
  same: (a, b) => alike(a, b, "parts", "hertz", "ohms", "henries", "farads", "volts"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** A resistor, a coil and a capacitor on a supply whose frequency can be tuned. */
export function AcCircuit() {
  return <SimulationScreen sim={AC_CIRCUIT} />;
}
