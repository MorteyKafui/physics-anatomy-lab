"use client";

import { SYRINGE, SyringeFigure, SyringeInside } from "@pa/apparatus/gas-syringe";
import { t } from "@pa/i18n";
import { GASES } from "@pa/physics";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { GAS_CASES, happensOf } from "./cases";
import {
  AIR,
  boyleCurve,
  CELSIUS,
  CHOICES,
  filled,
  heated,
  INITIAL,
  inverseCurve,
  kelvin,
  LAWS,
  molarOf,
  moved,
  pressureOf,
  readingsOf,
  slideRange,
  speedCurve,
  spreadCurve,
  tapped,
  VOLUME,
  warmCurve,
  type GasState,
} from "./model";
import { GAS_PUZZLES } from "./puzzles";
import { GAS_WALK } from "./walk";

const kpa = (s: GasState) => pressureOf(s).toFixed(0);

/** The bench, with what its button does. */
function Figure({ ctx }: { ctx: FigureContext<GasState> }) {
  const { state, set, actions, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const taps = actions.tap ?? 0;
  const tappedAt = useRef(taps);
  useEffect(() => {
    if (tappedAt.current === taps) return;
    tappedAt.current = taps;
    const was = latest.current;
    const next = tapped(was);
    set(next);
    say(
      t(next.air > was.air ? "gs.said.in" : next.air < was.air ? "gs.said.out" : "gs.said.same", {
        kpa: kpa(next),
      }),
    );
  }, [taps, set, say]);

  return (
    <SyringeFigure
      volume={state.volume}
      celsius={state.celsius}
      pressure={pressureOf(state)}
      layers={{ labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("gs.figure.label")}
      valueText={t("gs.figure.value", { ml: state.volume.toFixed(1), kpa: kpa(state) })}
      onVolume={(ml) => set(moved(latest.current, snap(ml, VOLUME)))}
      onTap={() => ctx.act("tap")}
    />
  );
}

const gasName = (s: GasState) => t(`gs.gas.${s.gas}`);
/** Before this, another gas under the very same conditions. */
const swapped = (s: GasState, before: readonly GasState[]) =>
  before.findLast(
    (b) => b.gas !== s.gas && b.volume === s.volume && b.celsius === s.celsius && b.air === s.air,
  );

const IN_WORDS = {
  asAir: t("gs.in.asAir"),
  dots: t("gs.in.dots"),
  speeds: t("gs.in.speeds"),
  average: (v: string) => t("gs.in.average", { v }),
  axis: t("gs.in.axis"),
  count: t("gs.in.count"),
  countShort: t("gs.in.countShort"),
  seconds: (n: number) => t("gs.in.seconds", { n }),
  counting: (n: number) => t("gs.in.counting", { n }),
  counted: (n: number, s: number) => t("gs.in.counted", { n, s }),
  before: (n: number, s: number) => t("gs.in.before", { n, s }),
};

const near = (a: number, b: number, share: number) => Math.abs(a / b - 1) <= share;
/** Before this, the same air at the same temperature under half the pressure. */
const doubled = (s: GasState, before: readonly GasState[]) =>
  before.findLast(
    (b) =>
      b.celsius === s.celsius && b.air === s.air && near(pressureOf(s) / pressureOf(b), 2, 0.03),
  );
/** Before this, the same air in the same space, cooler by 30 degrees or more. */
const warmed = (s: GasState, before: readonly GasState[]) =>
  before.findLast((b) => b.volume === s.volume && b.air === s.air && s.celsius - b.celsius >= 30);
/** Before this, twice the air or more in the same space at the same temperature. */
const emptied = (s: GasState, before: readonly GasState[]) =>
  before.findLast(
    (b) => b.volume === s.volume && b.celsius === s.celsius && near(b.air / s.air, 2, 0.05),
  );
/** Before this, the same air 30 degrees or more cooler, in less space, at the same pressure. */
const spread = (s: GasState, before: readonly GasState[]) =>
  before.findLast(
    (b) =>
      b.air === s.air && s.celsius - b.celsius >= 30 && near(pressureOf(s), pressureOf(b), 0.015),
  );

export const GAS_SYRINGE: Simulation<GasState> = {
  id: "gas-syringe",
  name: t("gs.name"),
  subtitle: t("gs.on"),
  colour: "var(--pa-topic-heat)",
  question: t("gs.question"),
  lead: t("gs.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("gs.time.slowed"),
  controls: [
    {
      kind: "choice",
      id: "gas",
      label: t("gs.gas"),
      options: CHOICES.map((value) => ({ value, label: t(`gs.gas.${value}`) })),
      note: (s) => t("gs.gas.note", { g: molarOf(s).toFixed(0) }),
      get: (s) => s.gas,
      set: (s, gas) => ({ ...s, gas: CHOICES.find((x) => x === gas) ?? s.gas }),
    },
    {
      kind: "number",
      id: "volume",
      label: t("gs.volume"),
      unit: t("gs.unit.ml"),
      unitName: t("gs.unit.mlName"),
      spec: VOLUME,
      get: (s) => s.volume,
      note: (s) =>
        s.law === "charles" ? t("gs.volume.slides", { kpa: kpa(s) }) : t("gs.volume.note"),
      set: (s, volume) => moved(s, snap(volume, VOLUME)),
    },
    {
      kind: "number",
      id: "celsius",
      label: t("gs.celsius"),
      unit: t("gs.unit.c"),
      unitName: t("gs.unit.cName"),
      spec: CELSIUS,
      note: (s) => {
        if (s.unsaid) return t("gs.celsius.unsaid");
        const [low, high] = slideRange(s);
        if (s.law === "charles" && s.celsius === high && high < CELSIUS.max)
          return t("gs.celsius.out", { c: high });
        if (s.law === "charles" && s.celsius === low && low > CELSIUS.min)
          return t("gs.celsius.in", { c: low });
        return t("gs.celsius.note", { k: kelvin(s.celsius).toFixed(0) });
      },
      get: (s) => s.celsius,
      set: (s, celsius) => heated(s, snap(celsius, CELSIUS)),
    },
    {
      kind: "number",
      id: "air",
      label: t("gs.air"),
      unit: t("gs.unit.ml"),
      unitName: t("gs.unit.mlName"),
      spec: AIR,
      note: (s) => t(s.gas === "air" ? "gs.air.note" : "gs.air.bag"),
      get: (s) => s.air,
      set: (s, air) => filled(s, snap(air, AIR)),
    },
  ],
  actions: [{ id: "tap", label: t("gs.tap") }],
  layers: [
    {
      id: "hits",
      label: t("gs.tool.hits"),
      on: true,
      tool: { icon: "waves", does: t("gs.tool.hits.does") },
    },
    { id: "labels", label: t("gs.layer.labels"), on: false },
  ],
  legend: [
    { group: "syringe", letter: "A", label: t("gs.part.syringe") },
    { group: "plunger", letter: "B", label: t("gs.part.plunger") },
    { group: "gauge", letter: "C", label: t("gs.part.gauge") },
    { group: "heater", letter: "D", label: t("gs.part.heater") },
  ],
  watch: (s) => ({ value: kpa(s), unit: t("gs.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "pressure", label: t("gs.read.pressure"), value: `${r.pressure.toFixed(1)} kPa` },
      { id: "kelvin", label: t("gs.read.kelvin"), value: `${kelvin(s.celsius).toFixed(0)} K` },
      { id: "amount", label: t("gs.read.amount"), value: `${(r.amount * 1e3).toFixed(2)} mmol` },
      {
        id: "molecules",
        label: t("gs.read.molecules"),
        value: t("gs.read.count", { n: (r.molecules / 1e21).toFixed(2) }),
      },
      { id: "product", label: t("gs.read.product"), value: `${r.product.toFixed(2)} J` },
      { id: "molar", label: t("gs.read.molar"), value: `${molarOf(s).toFixed(1)} g/mol` },
      { id: "speed", label: t("gs.read.speed"), value: `${r.speed.toFixed(0)} m/s` },
    ];
  },
  graphs: [
    {
      id: "boyle",
      name: t("gs.boyle.name"),
      title: t("gs.boyle.title"),
      xLabel: t("gs.boyle.x"),
      yLabel: t("gs.boyle.y"),
      xMax: 65,
      yMax: 400,
      line: boyleCurve,
      point: (s) => [s.volume, pressureOf(s)],
      curve: (s) => `${s.celsius} ${s.air}`,
      caption: () => t("gs.boyle.caption"),
      label: (s) => t("gs.boyle.label", { x: s.volume.toFixed(1), y: kpa(s) }),
    },
    {
      id: "inverse",
      name: t("gs.inverse.name"),
      title: t("gs.inverse.title"),
      xLabel: t("gs.inverse.x"),
      yLabel: t("gs.boyle.y"),
      xMax: 0.055,
      yMax: 400,
      line: inverseCurve,
      point: (s) => [1 / s.volume, pressureOf(s)],
      curve: (s) => `${s.celsius} ${s.air}`,
      caption: () => t("gs.inverse.caption"),
      label: (s) => t("gs.inverse.label", { x: (1 / s.volume).toFixed(3), y: kpa(s) }),
    },
    {
      id: "warm",
      name: t("gs.warm.name"),
      title: t("gs.warm.title"),
      xLabel: t("gs.warm.x"),
      yLabel: t("gs.boyle.y"),
      xMin: -300,
      xMax: 100,
      yMax: 400,
      line: warmCurve,
      point: (s) => [s.celsius, pressureOf(s)],
      curve: (s) => `${s.volume} ${s.air}`,
      caption: () => t("gs.warm.caption"),
      label: (s) => t("gs.warm.label", { x: s.celsius, y: kpa(s) }),
    },
    {
      id: "spread",
      name: t("gs.spread.name"),
      title: t("gs.spread.title"),
      xLabel: t("gs.warm.x"),
      yLabel: t("gs.boyle.x"),
      xMin: -300,
      xMax: 100,
      yMax: 80,
      line: spreadCurve,
      point: (s) => [s.celsius, s.volume],
      curve: (s) => `${pressureOf(s).toFixed(1)} ${s.air}`,
      caption: () => t("gs.spread.caption"),
      label: (s) => t("gs.spread.label", { x: s.celsius, y: s.volume.toFixed(1) }),
    },
    {
      id: "speed",
      name: t("gs.speed.name"),
      title: t("gs.speed.title"),
      xLabel: t("gs.warm.x"),
      yLabel: t("gs.speed.y"),
      xMin: -300,
      xMax: 100,
      yMax: (s) => (s.gas === "helium" || s.gas === "neon" ? 1500 : 600),
      line: speedCurve,
      point: (s) => [s.celsius, readingsOf(s).speed],
      curve: (s) => s.gas,
      caption: () => t("gs.speed.caption"),
      label: (s) => t("gs.speed.label", { x: s.celsius, y: readingsOf(s).speed.toFixed(0) }),
    },
  ],
  cases: GAS_CASES,
  happens: happensOf,
  puzzles: GAS_PUZZLES,
  walk: GAS_WALK,
  prompts: [
    {
      id: "double",
      text: t("gs.try.double"),
      found: (s, before) => doubled(s, before) !== undefined,
      why: (s, before) =>
        t("gs.try.double.why", {
          from: (doubled(s, before) ?? s).volume.toFixed(1),
          to: s.volume.toFixed(1),
        }),
    },
    {
      id: "heat",
      text: t("gs.try.heat"),
      found: (s, before) => warmed(s, before) !== undefined,
      why: (s, before) => {
        const b = warmed(s, before) ?? s;
        return t("gs.try.heat.why", {
          k0: kelvin(b.celsius).toFixed(0),
          k1: kelvin(s.celsius).toFixed(0),
          p0: kpa(b),
          p1: kpa(s),
        });
      },
    },
    {
      id: "same",
      text: t("gs.try.same"),
      found: (s, before) => spread(s, before) !== undefined,
      why: (s, before) =>
        t("gs.try.same.why", {
          from: (spread(s, before) ?? s).volume.toFixed(1),
          to: s.volume.toFixed(1),
          kpa: kpa(s),
        }),
    },
    {
      id: "less",
      text: t("gs.try.less"),
      found: (s, before) => emptied(s, before) !== undefined,
      why: (s, before) => t("gs.try.less.why", { from: kpa(emptied(s, before) ?? s), to: kpa(s) }),
    },
    {
      id: "swap",
      text: t("gs.try.swap"),
      found: (s, before) => swapped(s, before) !== undefined,
      why: (s, before) => {
        const b = swapped(s, before) ?? s;
        return t("gs.try.swap.why", {
          kpa: kpa(s),
          was: gasName(b),
          now: gasName(s),
          v0: readingsOf(b).speed.toFixed(0),
          v1: readingsOf(s).speed.toFixed(0),
        });
      },
    },
  ],
  why: t("gs.why"),
  timeNote: t("gs.time.slowed"),
  hint: t("gs.figure.hint"),
  readout: (s) => t("gs.readout", { v: s.volume.toFixed(1), c: s.celsius, p: kpa(s) }),
  encode: (s) => ({
    v: s.volume.toFixed(1),
    c: String(s.celsius),
    air: String(s.air),
    gas: s.gas,
    law: s.law,
    v0: s.from.volume.toFixed(1),
    c0: String(s.from.celsius),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: typeof VOLUME | typeof CELSIUS | typeof AIR, or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const now = {
      volume: num("v", VOLUME, initial.volume),
      celsius: num("c", CELSIUS, initial.celsius),
    };
    const from = {
      volume: num("v0", VOLUME, now.volume),
      celsius: num("c0", CELSIUS, now.celsius),
    };
    const s: GasState = {
      ...now,
      air: num("air", AIR, initial.air),
      gas: CHOICES.find((x) => x === p.get("gas")) ?? initial.gas,
      law: LAWS.find((x) => x === p.get("law")) ?? "free",
      from,
    };
    // With the pressure kept, where the plunger is follows from the temperature.
    return s.law === "charles" ? heated({ ...s, ...from }, now.celsius) : s;
  },
  same: (a, b) =>
    a.volume === b.volume &&
    a.celsius === b.celsius &&
    a.air === b.air &&
    a.gas === b.gas &&
    Boolean(a.unnamed) === Boolean(b.unnamed) &&
    a.law === b.law &&
    a.from.volume === b.from.volume &&
    a.from.celsius === b.from.celsius &&
    Boolean(a.unsaid) === Boolean(b.unsaid),
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => (
    <SyringeInside
      volume={ctx.state.volume}
      most={SYRINGE.most}
      kelvin={kelvin(ctx.state.celsius)}
      molarMass={GASES[ctx.state.gas].molarMass}
      title={ctx.state.unnamed ? t("gs.in.unnamed") : t("gs.in.title", { gas: gasName(ctx.state) })}
      molecules={readingsOf(ctx.state).molecules}
      hits={Boolean(ctx.layers.hits)}
      paused={ctx.paused}
      still={ctx.still}
      words={IN_WORDS}
    />
  ),
};

export function GasSyringe() {
  return <SimulationScreen sim={GAS_SYRINGE} />;
}
