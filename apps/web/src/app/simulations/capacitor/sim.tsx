"use client";

import {
  CapacitorFigure,
  ChargingInside,
  PlatesInside,
  type CapacitorMoment,
  type ChargingMoment,
  type Slab,
  type Way,
} from "@pa/apparatus/capacitor";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/capacitor";
import { useCallback } from "react";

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
import { happensOf } from "./happens";
import {
  ACROSS,
  capacitanceOf,
  CHARGING_INITIAL,
  DONE,
  EMF,
  energyAt,
  FARADS,
  formulaOf,
  GAP,
  INITIAL,
  marksOf,
  microamps,
  momentOf,
  nc,
  OHMS,
  pf,
  platesOf,
  RELATIVE,
  significant,
  SLABS,
  small,
  switched,
  tauOf,
  VOLTS,
  voltsText,
  type CapState,
  type Look,
} from "./model";
import { CAPACITOR_PUZZLES } from "./puzzles";
import { CAPACITOR_WALK } from "./walk";

/** The clock, as the drawings hear it: the time, or null while the switch is off. */
function useRun(ctx: FigureContext<CapState>) {
  const { clock } = ctx;
  const hear = useCallback((draw: () => void) => clock.hear(draw), [clock]);
  const time = useCallback(() => (clock.mode === "held" ? null : clock.time), [clock]);
  return { hear, time };
}
/** With the switch off, a capacitor waits empty to be charged, or charged to be emptied. */
const at = (s: CapState, time: number | null) => momentOf(s, time ?? 0);

function Bench({ ctx }: { ctx: FigureContext<CapState> }) {
  const { state: s, set, say, act } = ctx;
  const { hear, time } = useRun(ctx);
  const plates = s.look === "plates";
  const moment = useCallback((): CapacitorMoment => {
    if (s.look === "plates")
      return {
        supply: `${s.volts} V`,
        volts: voltsText(platesOf(s).volts),
        amps: "",
        way: "off",
      };
    const now = time();
    const m = at(s, now);
    return {
      supply: `${s.emf.toFixed(1)} V`,
      volts: small(m.volts),
      amps: microamps(now === null ? 0 : m.current),
      way: now === null ? "off" : s.way,
    };
  }, [s, time]);
  return (
    <CapacitorFigure
      setup={
        plates
          ? {
              kind: "plates",
              radius: s.across / 2,
              gap: s.gap,
              slab: s.slab,
              joined: s.joined,
              charged: Math.min(1, Math.sqrt(platesOf(s).charge / 4e-8)),
            }
          : { kind: "charging" }
      }
      hear={hear}
      moment={moment}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t(plates ? "cp.figure.plates" : "cp.figure.charging")}
      onGap={(gap) => set({ ...s, gap: snap(gap, GAP) })}
      onSwitch={() => {
        if (!plates) return act("release");
        const next = switched(s);
        set(next);
        say(t(next.joined ? "cp.said.joined" : "cp.said.alone"));
      }}
    />
  );
}

function Inside({ ctx }: { ctx: FigureContext<CapState> }) {
  const { state: s, hiding } = ctx;
  const { hear, time } = useRun(ctx);
  const moment = useCallback((): ChargingMoment => {
    const now = time();
    const m = at(s, now);
    const full = m.volts / s.emf;
    return {
      full,
      gone: s.way === "charge" ? full : 1 - full,
      way: now === null ? "off" : s.way,
      capacitor: small(m.volts),
      resistor: small(now === null ? 0 : Math.abs(m.current) * s.ohms * 1e3),
      current: microamps(now === null ? 0 : m.current),
    };
  }, [s, time]);
  if (s.look === "charging")
    return (
      <ChargingInside
        title={t("cp.in.charging")}
        label={t("cp.in.charging.label", {
          v: s.emf,
          r: s.ohms,
          c: hiding ? t("cp.in.unmarked") : `${s.farads} µF`,
        })}
        hear={hear}
        moment={moment}
        battery={`${s.emf} V`}
        resistance={`${s.ohms} kΩ`}
        capacitance={hiding ? "?" : `${s.farads} µF`}
        charge={Boolean(ctx.layers.flow)}
      />
    );
  const now = platesOf(s);
  const reads = `${pf(now.farads)}, ${nc(now.charge)}, ${voltsText(now.volts)}`;
  return (
    <PlatesInside
      title={t("cp.in.plates")}
      reads={reads}
      label={t("cp.in.plates.label", { reads })}
      radius={s.across / 2}
      gap={s.gap}
      slab={s.slab}
      marks={marksOf(s)}
      lines={Boolean(ctx.layers.flow)}
    />
  );
}

// ---------- controls ----------
type Numbered = "across" | "gap" | "volts" | "emf" | "ohms" | "farads";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  across: ACROSS,
  gap: GAP,
  volts: VOLTS,
  emf: EMF,
  ohms: OHMS,
  farads: FARADS,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  more: Partial<NumberControl<CapState>> = {},
): NumberControl<CapState> => ({
  kind: "number",
  id,
  label: t(`cp.${id}`),
  unit,
  unitName,
  spec: SPECS[id],
  get: (s) => s[id],
  set: (s, v) => ({ ...s, [id]: snap(v, SPECS[id]) }),
  ...more,
});
const LOOK: Control<CapState> = {
  kind: "choice",
  id: "look",
  label: t("cp.look"),
  options: (["plates", "charging"] as const).map((value) => ({
    value,
    label: t(`cp.look.${value}`),
  })),
  get: (s) => s.look,
  set: (s, look) => ({ ...s, look: look as Look }),
};
const CONTROLS: Readonly<Record<Look, readonly Control<CapState>[]>> = {
  plates: [
    LOOK,
    number("gap", "mm", t("cp.unit.mm")),
    number("across", "cm", t("cp.unit.cm")),
    {
      kind: "choice",
      id: "slab",
      label: t("cp.slab"),
      options: SLABS.map((value) => ({ value, label: t(`cp.slab.${value}`) })),
      note: (s) => t("cp.slab.note", { r: RELATIVE[s.slab] }),
      get: (s) => s.slab,
      set: (s, slab) => ({ ...s, slab: slab as Slab }),
    },
    number("volts", "V", t("cp.unit.v"), {
      note: (s) => (s.joined ? "" : t("cp.volts.alone")),
    }),
  ],
  charging: [
    LOOK,
    {
      kind: "choice",
      id: "way",
      label: t("cp.way"),
      options: (["charge", "empty"] as const).map((value) => ({
        value,
        label: t(`cp.way.${value}`),
      })),
      get: (s) => s.way,
      set: (s, way) => ({ ...s, way: way as Way }),
    },
    number("ohms", "kΩ", t("cp.unit.kohm")),
    number("farads", "µF", t("cp.unit.uf")),
    number("emf", "V", t("cp.unit.v")),
  ],
};

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
/** Gaps close together where the line bends most. */
const GAPS = Array.from({ length: 49 }, (_, i) => GAP.min + (GAP.max - GAP.min) * (i / 48) ** 2);
const PLATE_GRAPHS: readonly [Graph<CapState>, Graph<CapState>] = [
  {
    id: "gap",
    name: t("cp.graph.gap"),
    title: t("cp.graph.gap.title"),
    xLabel: t("cp.graph.gap.x"),
    yLabel: t("cp.graph.gap.y"),
    xMax: GAP.max,
    yMax: (s) => topFor(capacitanceOf({ ...s, gap: GAP.min }) * 1e12),
    line: (s) => GAPS.map((gap) => [gap, capacitanceOf({ ...s, gap }) * 1e12] as const),
    point: (s) => [s.gap, capacitanceOf(s) * 1e12],
    curve: (s) => `${s.across} ${s.slab}`,
    caption: () => t("cp.graph.gap.caption"),
    label: (s) => t("cp.graph.gap.label", { d: s.gap, c: pf(capacitanceOf(s)) }),
  },
  {
    id: "charge",
    name: t("cp.graph.charge"),
    title: t("cp.graph.charge.title"),
    xLabel: t("cp.graph.charge.x"),
    yLabel: t("cp.graph.charge.y"),
    xMax: VOLTS.max,
    yMax: (s) => topFor(capacitanceOf(s) * VOLTS.max * 1e9),
    line: (s) => [
      [0, 0],
      [VOLTS.max, capacitanceOf(s) * VOLTS.max * 1e9],
    ],
    point: (s) => [platesOf(s).volts, platesOf(s).charge * 1e9],
    curve: (s) => `${s.across} ${s.slab} ${s.gap}`,
    caption: () => t("cp.graph.charge.caption"),
    label: (s) =>
      t("cp.graph.charge.label", { v: voltsText(platesOf(s).volts), q: nc(platesOf(s).charge) }),
  },
];
const CHARGING_GRAPHS: readonly [Graph<CapState>] = [
  {
    id: "tau",
    name: t("cp.graph.tau"),
    title: t("cp.graph.tau.title"),
    xLabel: t("cp.graph.tau.x"),
    yLabel: t("cp.graph.tau.y"),
    xMax: 50,
    yMax: (s) => topFor((s.farads * 50) / 1e3),
    line: (s) => [
      [0, 0],
      [50, (s.farads * 50) / 1e3],
    ],
    point: (s) => [s.ohms, tauOf(s)],
    curve: (s) => `${s.farads}`,
    caption: () => t("cp.graph.tau.caption"),
    label: (s) => t("cp.graph.tau.label", { r: s.ohms, s: significant(tauOf(s)) }),
  },
];
const RUN: Run<CapState> = {
  release: t("cp.run.release"),
  hold: t("cp.run.hold"),
  said: t("cp.run.said"),
  ends: {
    at: (s) => DONE * tauOf(s),
    said: (s) => t(`cp.run.end.${s.way}`),
  },
  step: 0.1,
  span: (s) => DONE * tauOf(s),
  time: {
    unit: "s",
    axis: t("cp.time.axis"),
    rates: [
      { rate: 1, label: t("cp.rate.one") },
      { rate: 5, label: t("cp.rate.five") },
      { rate: 20, label: t("cp.rate.twenty") },
    ],
  },
  stopwatch: true,
  tracks: [
    {
      id: "volts",
      name: t("cp.track.volts"),
      title: t("cp.track.volts.title"),
      yLabel: t("cp.track.volts.y"),
      lines: [
        { name: t("cp.track.volts.capacitor"), at: (s, time) => momentOf(s, time).volts },
        {
          name: t("cp.track.volts.resistor"),
          at: (s, time) => Math.abs(momentOf(s, time).current) * s.ohms * 1e3,
        },
      ],
      range: (s) => [0, Math.ceil(s.emf * 1.05)],
      label: (s) => t(`cp.track.volts.${s.way}`, { v: s.emf }),
    },
    {
      id: "current",
      name: t("cp.track.current"),
      title: t("cp.track.current.title"),
      yLabel: t("cp.track.current.y"),
      lines: [{ name: t("cp.track.current"), at: (s, time) => momentOf(s, time).current * 1e6 }],
      range: (s) => {
        const top = topFor((s.emf / s.ohms) * 1e3);
        return s.way === "charge" ? [0, top] : [-top, 0];
      },
      label: () => t("cp.track.current.label"),
    },
    {
      id: "energy",
      bars: true,
      name: t("cp.track.energy"),
      title: t("cp.track.energy.title"),
      yLabel: t("cp.track.energy.y"),
      lines: [
        { name: t("cp.track.energy.kept"), at: (s, time) => energyAt(s, time).kept },
        { name: t("cp.track.energy.heat"), at: (s, time) => energyAt(s, time).heat },
      ],
      sum: t("cp.track.energy.sum"),
      range: (s) => [0, topFor(s.farads * s.emf ** 2 * 1e-3 * (s.way === "charge" ? 1 : 0.5))],
      label: () => t("cp.track.energy.label"),
    },
  ],
};

// ---------- something to find ----------
const alike = (a: CapState, b: CapState, ...keys: (keyof CapState)[]) =>
  keys.every((k) => a[k] === b[k]);
const plates = (before: readonly CapState[]) => before.filter((b) => b.look === "plates");
const charging = (before: readonly CapState[]) => before.filter((b) => b.look === "charging");
const wider = (s: CapState, before: readonly CapState[]) =>
  s.joined
    ? plates(before).findLast((b) => alike(b, s, "across", "slab") && b.gap === 2 * s.gap)
    : undefined;
/** The same plates, left alone since the switch was opened, before they were changed. */
const alone = (s: CapState, before: readonly CapState[]) =>
  s.joined ? undefined : plates(before).find((b) => !b.joined && b.kept === s.kept);
const airOf = (s: CapState, before: readonly CapState[]) =>
  plates(before).findLast(
    (b) => b.slab === "air" && alike(b, s, "across", "gap", "joined") && b.kept === s.kept,
  );
const quicker = (s: CapState, before: readonly CapState[]) =>
  charging(before).findLast(
    (b) => b.farads === s.farads && Math.abs(tauOf(s) / tauOf(b) - 2) < 0.02,
  );
const twin = (s: CapState, before: readonly CapState[]) =>
  charging(before).findLast((b) => b.ohms !== s.ohms && Math.abs(tauOf(b) / tauOf(s) - 1) < 0.03);
const PROMPTS: Readonly<Record<Look, readonly TryThis<CapState>[]>> = {
  plates: [
    {
      id: "closer",
      text: t("cp.try.closer"),
      found: (s, before) => wider(s, before) !== undefined,
      why: (s, before) =>
        t("cp.try.closer.why", {
          from: pf(capacitanceOf(wider(s, before) ?? s)),
          to: pf(capacitanceOf(s)),
        }),
    },
    {
      id: "pull",
      text: t("cp.try.pull"),
      found: (s, before) => {
        const b = alone(s, before);
        return b !== undefined && platesOf(s).volts > 1.5 * platesOf(b).volts;
      },
      why: (s, before) =>
        t("cp.try.pull.why", {
          from: voltsText(platesOf(alone(s, before) ?? s).volts),
          to: voltsText(platesOf(s).volts),
        }),
    },
    {
      id: "slab",
      text: t("cp.try.slab"),
      found: (s, before) =>
        s.slab !== "air" && platesOf(s).charge > 0 && airOf(s, before) !== undefined,
      why: (s, before) => {
        const [was, now] = [platesOf(airOf(s, before) ?? s), platesOf(s)];
        return s.joined
          ? t("cp.try.slab.why.joined", { from: nc(was.charge), to: nc(now.charge) })
          : t("cp.try.slab.why.alone", {
              from: voltsText(was.volts),
              to: voltsText(now.volts),
            });
      },
    },
  ],
  charging: [
    {
      id: "slower",
      text: t("cp.try.slower"),
      found: (s, before) => quicker(s, before) !== undefined,
      why: (s, before) =>
        t("cp.try.slower.why", {
          from: significant(tauOf(quicker(s, before) ?? s)),
          to: significant(tauOf(s)),
        }),
    },
    {
      id: "twin",
      text: t("cp.try.twin"),
      found: (s, before) => twin(s, before) !== undefined,
      why: (s) => t("cp.try.twin.why", { s: significant(tauOf(s)) }),
    },
    {
      id: "empty",
      text: t("cp.try.empty"),
      found: (s) => s.way === "empty",
      why: () => t("cp.try.empty.why"),
    },
  ],
};

// ---------- the share link ----------
const encode = (s: CapState): Record<string, string> =>
  s.look === "plates"
    ? {
        look: s.look,
        d: String(s.gap),
        a: String(s.across),
        in: s.slab,
        v: String(s.volts),
        // Left alone, what matters is the charge on the plates, in nC.
        ...(!s.joined && { q: (s.kept * 1e9).toFixed(3) }),
      }
    : {
        look: s.look,
        way: s.way,
        r: String(s.ohms),
        c: String(s.farads),
        e: String(s.emf),
      };
function decode(query: string, initial: CapState): CapState {
  const p = new URLSearchParams(query);
  const num = (key: string, id: Numbered) => {
    const raw = p.get(key);
    const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
    return Number.isFinite(v) ? snap(v, SPECS[id]) : initial[id];
  };
  const kept = Number(p.get("q") ?? Number.NaN);
  const next: CapState = {
    ...initial,
    look: (["plates", "charging"] as const).find((l) => l === p.get("look")) ?? initial.look,
    gap: num("d", "gap"),
    across: num("a", "across"),
    slab: SLABS.find((x) => x === p.get("in")) ?? initial.slab,
    volts: num("v", "volts"),
    way: (["charge", "empty"] as const).find((w) => w === p.get("way")) ?? initial.way,
    ohms: num("r", "ohms"),
    farads: num("c", "farads"),
    emf: num("e", "emf"),
  };
  // No more than the supply could have put on the largest plates, at their closest.
  const most = capacitanceOf({ across: ACROSS.max, gap: GAP.min, slab: "glass" }) * VOLTS.max;
  return Number.isFinite(kept) && kept >= 0
    ? { ...next, joined: false, kept: Math.min(kept * 1e-9, most) }
    : next;
}

function readingsFor(s: CapState): readonly Reading[] {
  if (s.look === "charging") {
    const full = momentOf({ ...s, way: "empty" }, 0);
    return [
      { id: "tau", label: t("cp.read.tau"), value: `${significant(tauOf(s))} s` },
      { id: "half", label: t("cp.read.half"), value: `${significant(tauOf(s) * Math.LN2)} s` },
      {
        id: "first",
        label: t("cp.read.first"),
        value: microamps(s.emf / (s.ohms * 1e3)),
      },
      { id: "full", label: t("cp.read.full"), value: `${significant(full.charge * 1e3)} mC` },
      { id: "energy", label: t("cp.read.energy"), value: `${significant(full.energy * 1e3)} mJ` },
      { id: "is", label: t("cp.read.is"), value: t(`cp.is.${s.way}`), status: true },
    ];
  }
  const now = platesOf(s);
  return [
    { id: "real", label: t("cp.read.real"), value: pf(now.farads) },
    { id: "formula", label: t("cp.read.formula"), value: pf(formulaOf(s)) },
    { id: "charge", label: t("cp.read.charge"), value: nc(now.charge) },
    { id: "volts", label: t("cp.read.volts"), value: voltsText(now.volts) },
    { id: "energy", label: t("cp.read.energy"), value: `${significant(now.energy * 1e6)} µJ` },
    { id: "field", label: t("cp.read.field"), value: `${significant(now.field / 1e3)} kV/m` },
    {
      id: "is",
      label: t("cp.read.is"),
      value: t(s.joined ? "cp.is.joined" : "cp.is.alone"),
      status: true,
    },
  ];
}

const PARTS: Readonly<Record<Look, readonly string[]>> = {
  plates: ["plates", "slab", "supply", "switch", "voltmeter"],
  charging: ["supply", "switch", "resistor", "ammeter", "can", "voltmeter"],
};
function screenOf(look: Look): Simulation<CapState> {
  const isPlates = look === "plates";
  return {
    id: "capacitor",
    name: t("cp.name"),
    subtitle: t("cp.on"),
    colour: "var(--pa-topic-electricity)",
    question: t(`cp.${look}.question`),
    lead: t(`cp.${look}.lead`),
    initial: isPlates ? INITIAL : CHARGING_INITIAL,
    rate: 1,
    ...(isPlates ? { slowed: t("cp.time.plates") } : { run: RUN }),
    controls: CONTROLS[look],
    actions: isPlates
      ? [
          {
            id: "switch",
            label: (s) => t(s.joined ? "cp.switch.open" : "cp.switch.close"),
            set: switched,
            said: (s) => t(s.joined ? "cp.said.joined" : "cp.said.alone"),
          },
        ]
      : [],
    layers: [
      {
        id: "flow",
        label: t(isPlates ? "cp.tool.lines" : "cp.tool.charge"),
        on: true,
        tool: {
          icon: "waves",
          does: t(isPlates ? "cp.tool.lines.does" : "cp.tool.charge.does"),
        },
      },
      { id: "labels", label: t("cp.layer.labels"), on: false },
    ],
    legend: PARTS[look].map((group, i) => ({
      group,
      letter: "ABCDEF"[i]!,
      label: t(`cp.part.${group === "switch" ? `switch.${look}` : group}` as MessageKey),
    })),
    watch: (s) =>
      isPlates
        ? { value: significant(platesOf(s).farads * 1e12), unit: t("cp.watch.plates") }
        : { value: significant(tauOf(s)), unit: t("cp.watch.charging") },
    happens: happensOf,
    puzzles: CAPACITOR_PUZZLES,
    readings: readingsFor,
    graphs: isPlates ? PLATE_GRAPHS : CHARGING_GRAPHS,
    walk: CAPACITOR_WALK,
    prompts: PROMPTS[look],
    why: t(`cp.${look}.why`),
    timeNote: t("cp.time.plates"),
    hint: t(isPlates ? "cp.hint.plates" : "cp.hint.charging"),
    readout: (s) =>
      isPlates
        ? `${s.gap} mm: ${pf(platesOf(s).farads)}, ${voltsText(platesOf(s).volts)}`
        : `${s.ohms} kΩ, ${s.farads} µF, ${s.emf} V`,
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
const FORMS = { plates: screenOf("plates"), charging: screenOf("charging") };
export const CAPACITOR: Simulation<CapState> = {
  ...FORMS.plates,
  forms: { all: Object.values(FORMS), of: (s) => FORMS[s.look] },
};

/** A capacitor: two plates to pull apart, and one to charge and empty. */
export function Capacitor() {
  return <SimulationScreen sim={CAPACITOR} />;
}
