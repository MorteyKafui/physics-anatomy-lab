"use client";

import {
  FloatFigure,
  FloatInside,
  type FloatSetup,
  type Liquid,
  type Material,
} from "@pa/apparatus/floating-and-sinking";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/floating-and-sinking";
import { useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Graph, NumberControl, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  asideOf,
  dense,
  densityOf,
  DOWN,
  FLUID,
  grams,
  gramsOf,
  HEIGHT,
  HOLLOW,
  hungOf,
  INITIAL,
  isOf,
  LIQUIDS,
  massOf,
  MATERIALS,
  newtons,
  SOLID,
  wouldFloat,
  type FloatState,
} from "./model";
import { FLOAT_PUZZLES } from "./puzzles";
import { FLOAT_WALK } from "./walk";

const setupOf = (s: FloatState): FloatSetup => {
  const h = hungOf(s);
  return {
    material: s.material,
    liquid: s.liquid,
    height: s.height,
    depth: h.depth,
    under: h.under,
    slack: h.floats,
  };
};

function Bench({ ctx }: { ctx: FigureContext<FloatState> }) {
  const { state: s, set } = ctx;
  const from = useRef(0);
  const h = hungOf(s);
  return (
    <FloatFigure
      setup={setupOf(s)}
      newtons={newtons(h.pull)}
      grams={grams(gramsOf(s))}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("fl.figure.label", {
        is: t(`fl.is.${isOf(s)}`),
        n: newtons(h.pull),
        g: grams(gramsOf(s)),
      })}
      onDrag={(by, start) => {
        // From where the block is, not from how far its slack thread was let down.
        if (start) from.current = hungOf(s).depth;
        else set({ ...s, down: snap(from.current + by, DOWN) });
      }}
    />
  );
}

function Inside({ ctx }: { ctx: FigureContext<FloatState> }) {
  const { state: s, hiding } = ctx;
  const h = hungOf(s);
  const reads = `W = ${newtons(h.weight)}, U = ${newtons(h.upthrust)}, T = ${newtons(h.pull)}`;
  return (
    <FloatInside
      setup={setupOf(s)}
      hollow={s.hollow / 100}
      weight={h.weight}
      upthrust={h.upthrust}
      pull={h.pull}
      dense={FLUID[s.liquid]}
      presses={Boolean(ctx.layers.presses)}
      reads={hiding ? "" : reads}
      words={{
        title: t("fl.in.title"),
        weight: t("fl.in.weight"),
        upthrust: t("fl.in.upthrust"),
        pull: t("fl.in.pull"),
        pressure: t("fl.in.pressure"),
      }}
      label={t("fl.in.label", { reads: hiding ? "" : reads })}
    />
  );
}

// ---------- controls ----------
type Numbered = "down" | "height" | "hollow";
const SPECS: Readonly<Record<Numbered, NumberSpec>> = {
  down: DOWN,
  height: HEIGHT,
  hollow: HOLLOW,
};
const number = (
  id: Numbered,
  unit: string,
  unitName: string,
  note?: (s: FloatState) => string,
): NumberControl<FloatState> => ({
  kind: "number",
  id,
  label: t(`fl.${id}`),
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
/** Depths for a line, with the corners where it is just covered or just floats. */
const DEPTHS = Array.from({ length: 101 }, (_, i) => i / 10);
const against = (id: "pull" | "upthrust", top: (s: FloatState) => number): Graph<FloatState> => ({
  id,
  name: t(`fl.graph.${id}`),
  title: t(`fl.graph.${id}.title`),
  xLabel: t("fl.graph.x"),
  yLabel: t(`fl.graph.${id}.y`),
  xMax: DOWN.max,
  yMax: (s) => topFor(top(s)),
  line: (s) => DEPTHS.map((down) => [down, hungOf({ ...s, down })[id]] as const),
  point: (s) => [s.down, hungOf(s)[id]],
  curve: (s) => `${densityOf(s)} ${s.height} ${s.liquid}`,
  caption: (s) => t(`fl.graph.${id}.${wouldFloat(s) ? "floats" : "sinks"}`),
  label: (s) =>
    t("fl.graph.label", {
      d: s.down.toFixed(1),
      t: newtons(hungOf(s).pull),
      u: newtons(hungOf(s).upthrust),
    }),
});
const GRAPHS: readonly [Graph<FloatState>, ...Graph<FloatState>[]] = [
  against("pull", (s) => hungOf(s).weight),
  against("upthrust", (s) => hungOf({ ...s, down: DOWN.max }).upthrust),
];

// ---------- something to find ----------
const alike = (a: FloatState, b: FloatState, ...keys: (keyof FloatState)[]) =>
  keys.every((k) => a[k] === b[k]);
const floating = (s: FloatState) => hungOf(s).floats;
/** The same block, floating deeper in another liquid. */
const deeper = (s: FloatState, before: readonly FloatState[]) =>
  floating(s)
    ? before.findLast(
        (b) =>
          floating(b) &&
          alike(b, s, "material", "height", "hollow") &&
          hungOf(b).under > hungOf(s).under + 0.01,
      )
    : undefined;

const encode = (s: FloatState): Record<string, string> => ({
  of: s.material,
  in: s.liquid,
  h: String(s.height),
  hole: String(s.hollow),
  d: String(s.down),
});

export const FLOATING_AND_SINKING: Simulation<FloatState> = {
  id: "floating-and-sinking",
  name: t("fl.name"),
  subtitle: t("fl.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("fl.question"),
  lead: t("fl.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("fl.time"),
  controls: [
    number("down", "cm", t("fl.unit.cm"), (s) =>
      floating(s) ? t("fl.down.slack", { d: hungOf(s).depth.toFixed(1) }) : t("fl.down.note"),
    ),
    {
      kind: "choice",
      id: "material",
      label: t("fl.material"),
      long: true,
      options: MATERIALS.map((value) => ({
        value,
        label: t(`fl.material.${value}`, { d: SOLID[value] }),
      })),
      get: (s) => s.material,
      set: (s, material) => ({ ...s, material: material as Material }),
    },
    number("hollow", "%", t("fl.unit.percent"), (s) =>
      t("fl.hollow.note", { d: dense(densityOf(s)), m: grams(massOf(s)) }),
    ),
    {
      kind: "choice",
      id: "liquid",
      label: t("fl.liquid"),
      long: true,
      options: LIQUIDS.map((value) => ({
        value,
        label: t(`fl.liquid.${value}`, { d: FLUID[value] }),
      })),
      get: (s) => s.liquid,
      set: (s, liquid) => ({ ...s, liquid: liquid as Liquid }),
    },
    number("height", "cm", t("fl.unit.cm"), () => t("fl.height.note")),
  ],
  actions: [
    {
      id: "lift",
      label: (s) => t(s.down === 0 ? "fl.lower" : "fl.raise"),
      set: (s) => ({ ...s, down: s.down === 0 ? s.height / 2 : 0 }),
      said: (s) => t(`fl.is.${isOf(s)}`),
    },
  ],
  layers: [
    {
      id: "presses",
      label: t("fl.tool.pressure"),
      on: true,
      tool: { icon: "waves", does: t("fl.tool.pressure.does") },
    },
    { id: "labels", label: t("fl.layer.labels"), on: false },
  ],
  legend: (["newtonmeter", "block", "liquid", "balance", "stand"] as const).map((group, i) => ({
    group,
    letter: "ABCDE"[i]!,
    label: t(`fl.part.${group}`),
  })),
  watch: (s) => ({ value: hungOf(s).upthrust.toFixed(2), unit: t("fl.watch") }),
  happens: happensOf,
  puzzles: FLOAT_PUZZLES,
  readings: (s) => {
    const h = hungOf(s);
    return [
      { id: "weight", label: t("fl.read.weight"), value: newtons(h.weight) },
      { id: "upthrust", label: t("fl.read.upthrust"), value: newtons(h.upthrust) },
      { id: "pull", label: t("fl.read.pull"), value: newtons(h.pull) },
      { id: "aside", label: t("fl.read.aside"), value: `${asideOf(s).toFixed(1)} cm³` },
      { id: "balance", label: t("fl.read.balance"), value: grams(gramsOf(s)) },
      { id: "density", label: t("fl.read.density"), value: dense(densityOf(s)) },
      { id: "is", label: t("fl.read.is"), value: t(`fl.is.${isOf(s)}`), status: true },
    ];
  },
  graphs: GRAPHS,
  walk: FLOAT_WALK,
  prompts: [
    {
      id: "most",
      text: t("fl.try.most"),
      found: (s) => hungOf(s).under === s.height && s.down >= s.height + 0.5,
      why: (s) => t("fl.try.most.why", { u: newtons(hungOf(s).upthrust) }),
    },
    {
      id: "ship",
      text: t("fl.try.ship"),
      found: (s) => s.material === "iron" && s.liquid !== "mercury" && floating(s),
      why: (s) =>
        t("fl.try.ship.why", { d: densityOf(s).toFixed(2), l: FLUID[s.liquid].toFixed(2) }),
    },
    {
      id: "higher",
      text: t("fl.try.higher"),
      found: (s, before) => deeper(s, before) !== undefined,
      why: (s, before) => {
        const share = (x: FloatState) => ((hungOf(x).under / x.height) * 100).toFixed(0);
        return t("fl.try.higher.why", { from: share(deeper(s, before) ?? s), to: share(s) });
      },
    },
    {
      id: "mercury",
      text: t("fl.try.mercury"),
      found: (s) => s.hollow === 0 && s.material === "iron" && floating(s),
      why: () => t("fl.try.mercury.why"),
    },
  ],
  why: t("fl.why"),
  timeNote: t("fl.time"),
  hint: t("fl.hint"),
  readout: (s) => `${s.down.toFixed(1)} cm: ${newtons(hungOf(s).pull)}, ${grams(gramsOf(s))}`,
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
      material: MATERIALS.find((x) => x === p.get("of")) ?? initial.material,
      liquid: LIQUIDS.find((x) => x === p.get("in")) ?? initial.liquid,
      height: num("h", "height"),
      hollow: num("hole", "hollow"),
      down: num("d", "down"),
    };
  },
  same: (a, b) => alike(a, b, "material", "liquid", "height", "hollow", "down", "secret"),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Inside ctx={ctx} />,
};

/** A block let down into a liquid, weighed from above and from below. */
export function FloatingAndSinking() {
  return <SimulationScreen sim={FLOATING_AND_SINKING} />;
}
