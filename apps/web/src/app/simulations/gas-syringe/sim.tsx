"use client";

import { SYRINGE, SyringeFigure, SyringeInside } from "@pa/apparatus/gas-syringe";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  AIR,
  boyleCurve,
  CELSIUS,
  INITIAL,
  inverseCurve,
  kelvin,
  pressureOf,
  readingsOf,
  tapped,
  VOLUME,
  warmCurve,
  type GasState,
} from "./model";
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
      onVolume={(ml) => set({ ...latest.current, volume: snap(ml, VOLUME) })}
      onTap={() => ctx.act("tap")}
    />
  );
}

const IN_WORDS = {
  title: t("gs.in.title"),
  dots: t("gs.in.dots"),
  speeds: t("gs.in.speeds"),
  average: (v: string) => t("gs.in.average", { v }),
  axis: t("gs.in.axis"),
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
      kind: "number",
      id: "volume",
      label: t("gs.volume"),
      unit: t("gs.unit.ml"),
      unitName: t("gs.unit.mlName"),
      spec: VOLUME,
      get: (s) => s.volume,
      set: (s, volume) => ({ ...s, volume: snap(volume, VOLUME) }),
    },
    {
      kind: "number",
      id: "celsius",
      label: t("gs.celsius"),
      unit: t("gs.unit.c"),
      unitName: t("gs.unit.cName"),
      spec: CELSIUS,
      note: (s) => t("gs.celsius.note", { k: kelvin(s.celsius).toFixed(0) }),
      get: (s) => s.celsius,
      set: (s, celsius) => ({ ...s, celsius: snap(celsius, CELSIUS) }),
    },
    {
      kind: "number",
      id: "air",
      label: t("gs.air"),
      unit: t("gs.unit.ml"),
      unitName: t("gs.unit.mlName"),
      spec: AIR,
      note: () => t("gs.air.note"),
      get: (s) => s.air,
      set: (s, air) => ({ ...s, air: snap(air, AIR) }),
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
  ],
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
  ],
  why: t("gs.why"),
  timeNote: t("gs.time.slowed"),
  hint: t("gs.figure.hint"),
  readout: (s) => t("gs.readout", { v: s.volume.toFixed(1), c: s.celsius, p: kpa(s) }),
  encode: (s) => ({ v: s.volume.toFixed(1), c: String(s.celsius), air: String(s.air) }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: typeof VOLUME | typeof CELSIUS | typeof AIR, or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    return {
      volume: num("v", VOLUME, initial.volume),
      celsius: num("c", CELSIUS, initial.celsius),
      air: num("air", AIR, initial.air),
    };
  },
  same: (a, b) => a.volume === b.volume && a.celsius === b.celsius && a.air === b.air,
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => (
    <SyringeInside
      volume={ctx.state.volume}
      most={SYRINGE.most}
      kelvin={kelvin(ctx.state.celsius)}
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
