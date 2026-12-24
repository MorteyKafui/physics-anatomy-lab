"use client";

import { LampsFigure, LampsInside } from "@pa/apparatus/lamps";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import type { LampJoin } from "@pa/physics";
import { useEffect, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  batteryCurve,
  CELL,
  CELLS,
  currentCurve,
  firstIn,
  INITIAL,
  INSIDE,
  joined,
  JOINS,
  LAMP,
  LAMPS,
  lightOf,
  readingsOf,
  resistanceCurve,
  toggle,
  withLamps,
  type LampsState,
} from "./model";
import { LAMP_PUZZLES } from "./puzzles";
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
    if (!next.out.includes(i)) return say(t("lp.said.back", { n: i + 1 }));
    const { each } = readingsOf(next);
    const inside = each.flatMap((_, k) => (next.out.includes(k) ? [] : [k]));
    const lit = inside.filter((k) => each[k]!.current > 0);
    say(
      lit.length === 0
        ? t("lp.said.dark", { n: i + 1 })
        : lit.length === inside.length
          ? t("lp.said.others", { n: i + 1 })
          : t("lp.said.some", { n: i + 1, lit: lit.map((k) => k + 1).join(", ") }),
    );
  };
  const flip = () => {
    const open = !latest.current.open;
    set({ ...latest.current, open });
    say(t(open ? "lp.said.opened" : "lp.said.closed"));
  };
  const doFlip = useRef(flip);
  useEffect(() => {
    doFlip.current = flip;
  });
  const flips = actions.switch ?? 0;
  const flipped = useRef(flips);
  useEffect(() => {
    if (flipped.current === flips) return;
    flipped.current = flips;
    doFlip.current();
  }, [flips]);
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
      probe={state.probe}
      volts={state.probe === "battery" ? r.battery : r.each[0]!.volts}
      layers={{ voltmeter: Boolean(ctx.layers.voltmeter), labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("lp.figure.label")}
      valueText={t(state.cells === 1 ? "lp.figure.one" : "lp.figure.value", { n: state.cells })}
      onCells={(cells) => set({ ...latest.current, cells: snap(cells, CELLS) })}
      onLamp={turn}
      onSwitch={flip}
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

/** Nothing unscrewed, the switch closed and the cells fresh. */
const whole = (s: LampsState) => s.out.length === 0 && !s.open && s.inside === CELL.fresh;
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
      (b.lamps === 1 || b.join === s.join),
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
      options: JOINS.map((value) => ({ value, label: t(`lp.join.${value}` as MessageKey) })),
      long: true,
      note: (s) => t(s.lamps === 1 ? "lp.join.one" : (`lp.join.${s.join}.note` as MessageKey)),
      get: (s) => s.join,
      set: (s, how) => joined(s, how as LampJoin),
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
    {
      kind: "number",
      id: "inside",
      label: t("lp.inside"),
      unit: t("lp.unit.ohm"),
      unitName: t("lp.unit.ohmName"),
      spec: INSIDE,
      note: () => t("lp.inside.note"),
      get: (s) => s.inside,
      set: (s, n) => ({ ...s, inside: snap(n, INSIDE) }),
    },
    {
      kind: "choice",
      id: "probe",
      label: t("lp.probe"),
      options: [
        { value: "lamp", label: t("lp.probe.lamp") },
        { value: "battery", label: t("lp.probe.battery") },
      ],
      get: (s) => s.probe,
      set: (s, probe) => ({ ...s, probe: probe === "battery" ? "battery" : "lamp" }),
    },
  ],
  actions: [
    { id: "unscrew", label: t("lp.unscrew") },
    { id: "switch", label: t("lp.switch") },
  ],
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
    { group: "switch", letter: "E", label: t("lp.part.switch") },
  ],
  watch: (s) => ({
    value: percent(lightOf(s)),
    unit: s.lamps === 1 ? t("lp.watch") : t("lp.watch.lamp", { n: (firstIn(s) ?? 0) + 1 }),
  }),
  happens: happensOf,
  puzzles: LAMP_PUZZLES,
  readings: (s) => {
    const r = readingsOf(s);
    const i = firstIn(s);
    const lamp = i === undefined ? undefined : r.each[i]!;
    const lit = lamp !== undefined && lamp.current > 0;
    const n = (i ?? 0) + 1;
    return [
      { id: "main", label: t("lp.read.main"), value: `${ma(r.main)} mA` },
      { id: "battery", label: t("lp.read.battery"), value: `${r.battery.toFixed(2)} V` },
      {
        id: "volts",
        label: t("lp.read.volts", { n }),
        value: lamp ? `${lamp.volts.toFixed(2)} V` : t("lp.read.none"),
      },
      {
        id: "amps",
        label: t("lp.read.amps", { n }),
        value: lamp ? `${ma(lamp.current)} mA` : t("lp.read.none"),
      },
      {
        id: "ohms",
        label: t("lp.read.ohms", { n }),
        value: lit ? `${lamp.resistance.toFixed(0)} Ω` : t("lp.read.none"),
      },
      {
        id: "power",
        label: t("lp.read.power", { n }),
        value: lit ? `${(lamp.volts * lamp.current).toFixed(3)} W` : t("lp.read.none"),
      },
      {
        id: "total",
        label: t("lp.read.total"),
        value: r.main > 0 ? `${(r.battery / r.main).toFixed(0)} Ω` : t("lp.read.none"),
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
              : (`lp.read.kind.${s.join}` as MessageKey),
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
      curve: (s) => `${s.cells} ${s.join} ${s.inside}`,
      caption: (s) => t(s.join === "parallel" ? "lp.battery.up" : "lp.battery.down"),
      label: (s) => t("lp.battery.label", { n: s.lamps, i: ma(readingsOf(s).main) }),
    },
  ],
  walk: LAMPS_WALK,
  prompts: [
    {
      id: "row",
      text: t("lp.try.row"),
      found: (s, before) =>
        s.join === "series" && s.lamps > 1 && whole(s) && alone(s, before) !== undefined,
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
      found: (s) => s.join === "series" && s.lamps > 1 && s.out.length > 0,
      why: () => t("lp.try.loop.why"),
    },
    {
      id: "side",
      text: t("lp.try.side"),
      found: (s) => s.join === "parallel" && s.lamps > 1 && whole(s) && lightOf(s) > 0.75,
      why: (s) =>
        t("lp.try.side.why", {
          v: readingsOf(s).each[0]!.volts.toFixed(1),
          i: ma(readingsOf(s).main),
        }),
    },
    {
      id: "branch",
      text: t("lp.try.branch"),
      found: (s) => s.join === "parallel" && s.lamps > 1 && s.out.length > 0 && lightOf(s) > 0,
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
    {
      id: "mixed",
      text: t("lp.try.mixed"),
      found: (s) => s.join === "then" && whole(s),
      why: (s) => {
        const { each, light } = readingsOf(s);
        return t("lp.try.mixed.why", {
          one: ma(each[0]!.current),
          two: ma(each[1]!.current),
          light: percent(light[0]!),
          dim: percent(light[1]!),
        });
      },
    },
    {
      id: "worn",
      text: t("lp.try.worn"),
      found: (s) =>
        s.join === "parallel" && s.lamps === 3 && s.out.length === 0 && !s.open && s.inside >= 3,
      why: (s) =>
        t("lp.try.worn.why", {
          v: readingsOf(s).battery.toFixed(1),
          alone: readingsOf({ ...s, lamps: 1 }).battery.toFixed(1),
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
    join: s.join,
    out: s.out.map((i) => i + 1).join("") || "0",
    sw: s.open ? "open" : "closed",
    r: s.inside.toFixed(2),
    vm: s.probe,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string, spec: NumberSpec, or: number) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const join = JOINS.find((j) => j === p.get("join")) ?? initial.join;
    const out = p.get("out") ?? "";
    // The lamps first, so that a mixed way of joining can bring its third.
    return joined(
      {
        cells: num("cells", CELLS, initial.cells),
        lamps: num("lamps", LAMPS, initial.lamps),
        join: initial.join,
        out: Array.from({ length: LAMPS.max }, (_, i) => i).filter(
          (i) =>
            i < (join === "then" || join === "beside" ? 3 : num("lamps", LAMPS, initial.lamps)) &&
            /^[1-9]{1,3}$/.test(out) &&
            out.includes(String(i + 1)),
        ),
        open: p.get("sw") === "open",
        inside: num("r", INSIDE, initial.inside),
        probe: p.get("vm") === "battery" ? "battery" : "lamp",
      },
      join,
    );
  },
  same: (a, b) =>
    a.cells === b.cells &&
    a.lamps === b.lamps &&
    a.join === b.join &&
    a.open === b.open &&
    a.inside === b.inside &&
    a.probe === b.probe &&
    a.out.join() === b.out.join(),
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => {
    const r = readingsOf(ctx.state);
    return (
      <LampsInside
        setup={ctx.state}
        glow={glowOf(ctx.state)}
        battery={r.battery}
        emf={ctx.state.cells * CELL.emf}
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
