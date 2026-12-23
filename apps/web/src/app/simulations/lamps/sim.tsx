"use client";

import { LampsFigure, LampsInside } from "@pa/apparatus/lamps";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import {
  batteryCurve,
  CELLS,
  currentCurve,
  firstIn,
  INITIAL,
  LAMP,
  LAMPS,
  lightOf,
  readingsOf,
  resistanceCurve,
  toggle,
  withLamps,
  type LampsState,
} from "./model";
import { LAMPS_WALK } from "./walk";

const percent = (share: number) => {
  const p = share * 100;
  return p === 0 ? "0" : p < 10 ? p.toFixed(1) : p.toFixed(0);
};
const ma = (amps: number) => (amps * 1e3).toFixed(0);
const glowOf = (s: LampsState) => {
  const r = readingsOf(s);
  return r.each.map((e, i) => ({ light: r.light[i]!, temperature: e.temperature }));
};

/** The bench, with what its button does. */
function Figure({ ctx }: { ctx: FigureContext<LampsState> }) {
  const { state, set, actions, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const turn = (i: number) => {
    const next = toggle(latest.current, i);
    set(next);
    const out = next.out.includes(i);
    const lit = lightOf(next) > 0;
    say(t(!out ? "lp.said.back" : lit ? "lp.said.others" : "lp.said.dark", { n: i + 1 }));
  };
  const doTurn = useRef(turn);
  useEffect(() => {
    doTurn.current = turn;
  });
  const turns = actions.unscrew ?? 0;
  const turned = useRef(turns);
  useEffect(() => {
    if (turned.current === turns) return;
    turned.current = turns;
    doTurn.current(0);
  }, [turns]);

  const r = readingsOf(state);
  return (
    <LampsFigure
      setup={state}
      glow={glowOf(state)}
      amps={r.main}
      volts={r.each[0]!.volts}
      layers={{ voltmeter: Boolean(ctx.layers.voltmeter), labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("lp.figure.label")}
      valueText={t(state.cells === 1 ? "lp.figure.one" : "lp.figure.value", { n: state.cells })}
      onCells={(cells) => set({ ...latest.current, cells: snap(cells, CELLS) })}
      onLamp={turn}
    />
  );
}

const IN_WORDS = {
  title: t("lp.in.title"),
  volts: (v: string) => t("lp.in.volts", { v }),
  amps: (i: string) => t("lp.in.amps", { i }),
  lamp: (n: number) => t("lp.in.lamp", { n }),
  battery: t("lp.in.battery"),
  gap: t("lp.in.gap"),
};

const whole = (s: LampsState) => s.out.length === 0;
/** One lamp alone on the same battery, before this. */
const alone = (s: LampsState, before: readonly LampsState[]) =>
  before.findLast((b) => b.lamps === 1 && whole(b) && b.cells === s.cells);
/** The same lamps on twice as many cells, before this. */
const twice = (s: LampsState, before: readonly LampsState[]) =>
  before.findLast(
    (b) =>
      whole(b) &&
      b.cells === 2 * s.cells &&
      b.lamps === s.lamps &&
      (b.lamps === 1 || b.parallel === s.parallel),
  );

export const LAMPS_SIM: Simulation<LampsState> = {
  id: "lamps",
  name: t("lp.name"),
  subtitle: t("lp.on"),
  colour: "var(--pa-topic-electricity)",
  question: t("lp.question"),
  lead: t("lp.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("lp.time.slowed"),
  controls: [
    {
      kind: "number",
      id: "lamps",
      label: t("lp.lamps"),
      unit: t("lp.unit.lamps"),
      unitName: t("lp.unit.lamps"),
      spec: LAMPS,
      get: (s) => s.lamps,
      set: (s, n) => withLamps(s, snap(n, LAMPS)),
    },
    {
      kind: "choice",
      id: "join",
      label: t("lp.join"),
      options: [
        { value: "series", label: t("lp.join.series") },
        { value: "parallel", label: t("lp.join.parallel") },
      ],
      note: (s) =>
        t(
          s.lamps === 1
            ? "lp.join.one"
            : s.parallel
              ? "lp.join.parallel.note"
              : "lp.join.series.note",
        ),
      get: (s) => (s.parallel ? "parallel" : "series"),
      set: (s, how) => ({ ...s, parallel: how === "parallel" }),
    },
    {
      kind: "number",
      id: "cells",
      label: t("lp.cells"),
      unit: t("lp.unit.cells"),
      unitName: t("lp.unit.cells"),
      spec: CELLS,
      note: (s) => t("lp.cells.note", { v: (s.cells * 1.5).toFixed(1) }),
      get: (s) => s.cells,
      set: (s, n) => ({ ...s, cells: snap(n, CELLS) }),
    },
  ],
  actions: [{ id: "unscrew", label: t("lp.unscrew") }],
  layers: [
    {
      id: "charge",
      label: t("lp.tool.charge"),
      on: true,
      tool: { icon: "waves", does: t("lp.tool.charge.does") },
    },
    {
      id: "voltmeter",
      label: t("lp.tool.voltmeter"),
      on: false,
      tool: { icon: "meter", does: t("lp.tool.voltmeter.does") },
    },
    { id: "labels", label: t("lp.layer.labels"), on: false },
  ],
  legend: [
    { group: "battery", letter: "A", label: t("lp.part.battery") },
    { group: "lamps", letter: "B", label: t("lp.part.lamps") },
    { group: "ammeter", letter: "C", label: t("lp.part.ammeter") },
    { group: "voltmeter", letter: "D", label: t("lp.part.voltmeter") },
  ],
  watch: (s) => ({ value: percent(lightOf(s)), unit: t("lp.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    const i = firstIn(s);
    const lamp = i === undefined ? undefined : r.each[i]!;
    const lit = lamp !== undefined && lamp.current > 0;
    return [
      { id: "main", label: t("lp.read.main"), value: `${ma(r.main)} mA` },
      { id: "battery", label: t("lp.read.battery"), value: `${r.battery.toFixed(2)} V` },
      {
        id: "volts",
        label: t("lp.read.volts"),
        value: lamp ? `${lamp.volts.toFixed(2)} V` : t("lp.read.none"),
      },
      {
        id: "amps",
        label: t("lp.read.amps"),
        value: lamp ? `${ma(lamp.current)} mA` : t("lp.read.none"),
      },
      {
        id: "ohms",
        label: t("lp.read.ohms"),
        value: lit ? `${lamp.resistance.toFixed(0)} Ω` : t("lp.read.none"),
      },
      {
        id: "heat",
        label: t("lp.read.heat"),
        value: lit ? `${(lamp.temperature - 273).toFixed(0)} °C` : t("lp.read.cold"),
      },
      {
        id: "kind",
        label: t("lp.read.kind"),
        value: t(
          !lit
            ? "lp.read.kind.open"
            : s.lamps === 1
              ? "lp.read.kind.one"
              : s.parallel
                ? "lp.read.kind.parallel"
                : "lp.read.kind.series",
        ),
        status: true,
      },
    ];
  },
  graphs: [
    {
      id: "current",
      name: t("lp.current.name"),
      title: t("lp.current.title"),
      xLabel: t("lp.current.x"),
      yLabel: t("lp.current.y"),
      xMax: 6.5,
      yMax: 70,
      line: currentCurve,
      point: (s) => {
        const e = readingsOf(s).each[firstIn(s) ?? 0]!;
        return firstIn(s) === undefined ? [Number.NaN, Number.NaN] : [e.volts, e.current * 1e3];
      },
      curve: () => "",
      caption: () => t("lp.current.caption"),
      label: (s) => {
        const e = readingsOf(s).each[firstIn(s) ?? 0]!;
        return t("lp.current.label", { v: e.volts.toFixed(2), i: ma(e.current) });
      },
    },
    {
      id: "resistance",
      name: t("lp.ohms.name"),
      title: t("lp.ohms.title"),
      xLabel: t("lp.current.x"),
      yLabel: t("lp.ohms.y"),
      xMax: 6.5,
      yMax: 110,
      line: resistanceCurve,
      point: (s) => {
        const i = firstIn(s);
        if (i === undefined) return [Number.NaN, Number.NaN];
        const e = readingsOf(s).each[i]!;
        return [e.volts, e.resistance];
      },
      curve: () => "",
      caption: () => t("lp.ohms.caption"),
      label: (s) => {
        const i = firstIn(s);
        if (i === undefined) return t("lp.ohms.none");
        const e = readingsOf(s).each[i]!;
        return t("lp.ohms.label", { v: e.volts.toFixed(2), r: e.resistance.toFixed(0) });
      },
    },
    {
      id: "battery",
      name: t("lp.battery.name"),
      title: t("lp.battery.title"),
      xLabel: t("lp.battery.x"),
      yLabel: t("lp.battery.y"),
      xMax: 3.2,
      xTicks: 4,
      yMax: 200,
      line: batteryCurve,
      point: (s) => [s.lamps, readingsOf(s).main * 1e3],
      curve: (s) => `${s.cells} ${s.parallel}`,
      caption: (s) => t(s.parallel ? "lp.battery.up" : "lp.battery.down"),
      label: (s) => t("lp.battery.label", { n: s.lamps, i: ma(readingsOf(s).main) }),
    },
  ],
  walk: LAMPS_WALK,
  prompts: [
    {
      id: "row",
      text: t("lp.try.row"),
      found: (s, before) =>
        !s.parallel && s.lamps > 1 && whole(s) && alone(s, before) !== undefined,
      why: (s) =>
        t("lp.try.row.why", {
          n: s.lamps,
          v: readingsOf(s).each[0]!.volts.toFixed(1),
          light: percent(lightOf(s)),
        }),
    },
    {
      id: "loop",
      text: t("lp.try.loop"),
      found: (s) => !s.parallel && s.lamps > 1 && s.out.length > 0,
      why: () => t("lp.try.loop.why"),
    },
    {
      id: "side",
      text: t("lp.try.side"),
      found: (s) => s.parallel && s.lamps > 1 && whole(s) && lightOf(s) > 0.75,
      why: (s) =>
        t("lp.try.side.why", {
          v: readingsOf(s).each[0]!.volts.toFixed(1),
          i: ma(readingsOf(s).main),
        }),
    },
    {
      id: "branch",
      text: t("lp.try.branch"),
      found: (s) => s.parallel && s.lamps > 1 && s.out.length > 0 && lightOf(s) > 0,
      why: () => t("lp.try.branch.why"),
    },
    {
      id: "half",
      text: t("lp.try.half"),
      found: (s, before) => whole(s) && twice(s, before) !== undefined,
      why: (s, before) =>
        t("lp.try.half.why", {
          from: ma(readingsOf(twice(s, before) ?? s).each[0]!.current),
          to: ma(readingsOf(s).each[0]!.current),
        }),
    },
  ],
  why: t("lp.why"),
  timeNote: t("lp.time.slowed"),
  hint: t("lp.figure.hint"),
  readout: (s) => {
    const r = readingsOf(s);
    return t("lp.readout", { v: r.each[0]!.volts.toFixed(2), i: ma(r.main) });
  },
  encode: (s) => ({
    cells: String(s.cells),
    lamps: String(s.lamps),
    join: s.parallel ? "parallel" : "series",
    out: s.out.map((i) => i + 1).join("") || "0",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: typeof LAMPS | typeof CELLS, or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const join = p.get("join");
    const out = p.get("out") ?? "";
    return withLamps(
      {
        cells: num("cells", CELLS, initial.cells),
        lamps: initial.lamps,
        parallel: join === "parallel" || (join !== "series" && initial.parallel),
        out: Array.from({ length: LAMPS.max }, (_, i) => i).filter(
          (i) => /^[1-9]{1,3}$/.test(out) && out.includes(String(i + 1)),
        ),
      },
      num("lamps", LAMPS, initial.lamps),
    );
  },
  same: (a, b) =>
    a.cells === b.cells &&
    a.lamps === b.lamps &&
    a.parallel === b.parallel &&
    a.out.join() === b.out.join(),
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => {
    const r = readingsOf(ctx.state);
    return (
      <LampsInside
        setup={ctx.state}
        glow={glowOf(ctx.state)}
        battery={r.battery}
        each={r.each}
        most={LAMP.volts}
        full={LAMP.amps}
        charge={Boolean(ctx.layers.charge)}
        paused={ctx.paused}
        still={ctx.still}
        words={IN_WORDS}
      />
    );
  },
};

export function Lamps() {
  return <SimulationScreen sim={LAMPS_SIM} />;
}
