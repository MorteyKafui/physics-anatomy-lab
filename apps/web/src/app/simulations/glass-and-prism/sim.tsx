"use client";

import { GlassFigure, GlassInside } from "@pa/apparatus/glass-and-prism";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  ANGLE,
  aroundOf,
  bendCurve,
  fitted,
  indexOf,
  INITIAL,
  LIGHTS,
  MATERIALS,
  prismCurve,
  ratioOf,
  readingsOf,
  ROUNDS,
  SHAPES,
  sineCurve,
  sinesOf,
  trapped,
  type GlassState,
} from "./model";
import { GLASS_PUZZLES } from "./puzzles";
import { GLASS_WALK } from "./walk";

const degrees = (v: number) => `${v.toFixed(1)}°`;
const shapeName = (s: GlassState) => t(`gp.shape.${s.shape}` as MessageKey);

/** The bench, with what its button does. */
function Figure({ ctx }: { ctx: FigureContext<GlassState> }) {
  const { state, set, actions, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const presses = actions.next ?? 0;
  const pressed = useRef(presses);
  useEffect(() => {
    if (pressed.current === presses) return;
    pressed.current = presses;
    const at = SHAPES.indexOf(latest.current.shape as (typeof SHAPES)[number]);
    const next = fitted({ ...latest.current, shape: SHAPES[(at + 1) % SHAPES.length]! });
    set(next);
    say(t(`gp.said.${next.shape}` as MessageKey));
  }, [presses, set, say]);

  return (
    <GlassFigure
      setup={state}
      layers={{ labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("gp.figure.label")}
      valueText={t("gp.figure.value", { deg: state.angle.toFixed(1) })}
      onAngle={(angle) => set({ ...latest.current, angle: snap(angle, ANGLE) })}
      onNext={() => ctx.act("next")}
    />
  );
}

const IN_WORDS = {
  title: t("gp.in.title"),
  normal: t("gp.in.normal"),
  real: (mm: string) => t("gp.in.real", { mm }),
  seems: (mm: string) => t("gp.in.seems", { mm }),
};
/** The curves depend on the block and on what is round it. */
const stuff = (s: GlassState) => `${s.material} ${s.round} ${s.light}`;

export const GLASS_AND_PRISM: Simulation<GlassState> = {
  id: "glass-and-prism",
  name: t("gp.name"),
  subtitle: t("gp.on"),
  colour: "var(--pa-topic-light)",
  question: t("gp.question"),
  lead: t("gp.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("gp.time.slowed"),
  controls: [
    {
      kind: "number",
      id: "angle",
      label: t("gp.angle"),
      unit: "°",
      unitName: t("gp.unit.degName"),
      spec: ANGLE,
      note: (s) =>
        t(
          s.shape === "half"
            ? "gp.angle.inside"
            : s.shape === "pin"
              ? "gp.angle.eye"
              : s.round === "water"
                ? "gp.angle.water"
                : "gp.angle.air",
        ),
      get: (s) => s.angle,
      set: (s, angle) => ({ ...s, angle: snap(angle, ANGLE) }),
    },
    {
      kind: "choice",
      id: "shape",
      label: t("gp.shape"),
      options: SHAPES.map((v) => ({ value: v, label: t(`gp.shape.${v}` as MessageKey) })),
      get: (s) => s.shape,
      set: (s, v) => fitted({ ...s, shape: SHAPES.find((x) => x === v) ?? s.shape }),
    },
    {
      kind: "choice",
      id: "round",
      label: t("gp.round"),
      options: ROUNDS.map((v) => ({ value: v, label: t(`gp.round.${v}` as MessageKey) })),
      note: (s) =>
        s.shape === "pin"
          ? t("gp.round.pin")
          : s.round === "water"
            ? t("gp.round.dish", { n: aroundOf(s).toFixed(3) })
            : t("gp.round.none"),
      get: (s) => s.round,
      set: (s, v) => fitted({ ...s, round: ROUNDS.find((x) => x === v) ?? s.round }),
    },
    {
      kind: "choice",
      id: "light",
      label: t("gp.light"),
      options: LIGHTS.map((v) => ({
        value: String(v),
        label: t(`gp.light.${v}` as MessageKey),
      })),
      note: (s) => (s.light === "white" ? t("gp.light.all") : `${s.light} nm`),
      get: (s) => String(s.light),
      set: (s, v) => ({ ...s, light: LIGHTS.find((x) => String(x) === v) ?? s.light }),
    },
    {
      kind: "choice",
      id: "material",
      label: t("gp.material"),
      options: MATERIALS.map((v) => ({
        value: v,
        label: t(`gp.material.${v}` as MessageKey),
      })),
      note: (s) =>
        t(s.light === "white" ? "gp.material.yellow" : "gp.material.index", {
          n: indexOf(s).toFixed(3),
        }),
      get: (s) => s.material,
      set: (s, v) => ({
        ...s,
        unmarked: false,
        material: MATERIALS.find((x) => x === v) ?? s.material,
      }),
    },
  ],
  actions: [{ id: "next", label: t("gp.next") }],
  layers: [
    {
      id: "angles",
      label: t("gp.tool.angles"),
      on: true,
      tool: { icon: "ruler", does: t("gp.tool.angles.does") },
    },
    { id: "labels", label: t("gp.layer.labels"), on: false },
  ],
  legend: [
    { group: "box", letter: "A", label: t("gp.part.box") },
    { group: "block", letter: "B", label: t("gp.part.block") },
    { group: "paper", letter: "C", label: t("gp.part.paper") },
    { group: "pack", letter: "D", label: t("gp.part.pack") },
  ],
  watch: (s) => {
    const { next, depth } = readingsOf(s);
    if (depth !== undefined) return { value: depth.toFixed(1), unit: t("gp.watch.depth") };
    if (next === undefined) return { value: "0", unit: t("gp.watch.none") };
    const unit =
      s.shape !== "half"
        ? "gp.watch.glass"
        : s.round === "water"
          ? "gp.watch.water"
          : "gp.watch.air";
    return { value: next.toFixed(1), unit: t(unit) };
  },
  readings: (s) => {
    const r = readingsOf(s);
    return [
      { id: "index", label: t("gp.read.index"), value: r.index.toFixed(3) },
      {
        id: "next",
        label: t("gp.read.next"),
        value: r.next === undefined ? t("gp.read.none") : degrees(r.next),
      },
      {
        id: "turned",
        label: t("gp.read.turned"),
        value: r.turned === undefined ? t("gp.read.trapped") : degrees(r.turned),
      },
      {
        id: "shift",
        label: t("gp.read.shift"),
        value: r.shift === undefined ? t("gp.read.onlyBlock") : `${r.shift.toFixed(1)} mm`,
      },
      {
        id: "depth",
        label: t("gp.read.depth"),
        value: r.depth === undefined ? t("gp.read.onlyPin") : `${r.depth.toFixed(1)} mm`,
      },
      {
        id: "critical",
        label: t("gp.read.critical"),
        value: ratioOf(s) > 1 ? degrees(r.critical) : t("gp.read.noCritical"),
      },
      {
        id: "spread",
        label: t("gp.read.spread"),
        value: r.spread === undefined ? t("gp.read.onlyPrism") : `${r.spread.toFixed(2)}°`,
      },
      {
        id: "reflected",
        label: t("gp.read.reflected"),
        value: `${(r.reflected * 100).toFixed(r.reflected < 0.1 ? 1 : 0)}%`,
      },
    ];
  },
  graphs: [
    {
      id: "bend",
      name: t("gp.bend.name"),
      title: t("gp.bend.title"),
      xLabel: t("gp.bend.x"),
      yLabel: t("gp.bend.y"),
      xMax: 90,
      yMax: 90,
      line: bendCurve,
      point: (s) => [s.angle, readingsOf(s).next ?? Number.NaN],
      curve: (s) => `${s.shape === "half"} ${stuff(s)}`,
      caption: (s) =>
        t(
          ratioOf(s) === 1
            ? "gp.bend.captionSame"
            : s.shape === "half"
              ? "gp.bend.captionOut"
              : "gp.bend.caption",
        ),
      label: (s) => {
        const { next } = readingsOf(s);
        return next === undefined
          ? t("gp.bend.none", { x: s.angle })
          : t("gp.bend.label", { x: s.angle, y: next.toFixed(1) });
      },
    },
    {
      id: "sines",
      name: t("gp.sines.name"),
      title: t("gp.sines.title"),
      xLabel: t("gp.sines.x"),
      yLabel: t("gp.sines.y"),
      xMax: 1,
      yMax: 1,
      line: sineCurve,
      point: (s) => {
        const [x, y] = sinesOf(s);
        return y > 1 ? [x, Number.NaN] : [x, y];
      },
      curve: stuff,
      caption: (s) =>
        t(s.round === "water" ? "gp.sines.captionWater" : "gp.sines.caption", {
          n: ratioOf(s).toFixed(3),
        }),
      label: (s) => t("gp.sines.label", { n: ratioOf(s).toFixed(3) }),
    },
    {
      id: "prism",
      name: t("gp.prism.name"),
      title: t("gp.prism.title"),
      xLabel: t("gp.bend.x"),
      yLabel: t("gp.prism.y"),
      xMax: 90,
      yMax: 90,
      line: prismCurve,
      // Where a prism would turn the ray, whatever block is on the paper.
      point: (s) => [s.angle, readingsOf({ ...s, shape: "prism" }).turned ?? Number.NaN],
      curve: stuff,
      caption: (s) => t("gp.prism.caption", { least: readingsOf(s).least.deviation.toFixed(1) }),
      label: (s) => {
        const { turned } = readingsOf({ ...s, shape: "prism" });
        return turned === undefined
          ? t("gp.prism.none", { x: s.angle })
          : t("gp.prism.label", { x: s.angle, y: turned.toFixed(1) });
      },
    },
  ],
  happens: happensOf,
  puzzles: GLASS_PUZZLES,
  walk: GLASS_WALK,
  prompts: [
    {
      id: "straight",
      text: t("gp.try.straight"),
      found: (s) => s.angle === 0,
      why: () => t("gp.try.straight.why"),
    },
    {
      id: "aside",
      text: t("gp.try.aside"),
      found: (s) => s.shape === "block" && (readingsOf(s).shift ?? 0) >= 30,
      why: (s) =>
        t("gp.try.aside.why", {
          mm: (readingsOf(s).shift ?? 0).toFixed(0),
          i: degrees(s.angle),
        }),
    },
    {
      id: "trapped",
      text: t("gp.try.trapped"),
      found: (s) => s.shape === "half" && trapped(s),
      why: (s) =>
        t("gp.try.trapped.why", {
          c: degrees(readingsOf(s).critical),
          what: t(`gp.material.${s.material}` as MessageKey).toLowerCase(),
        }),
    },
    {
      id: "colours",
      text: t("gp.try.colours"),
      found: (s) => s.light === "white" && (readingsOf(s).spread ?? 0) >= 1,
      why: (s) => t("gp.try.colours.why", { by: (readingsOf(s).spread ?? 0).toFixed(1) }),
    },
    {
      id: "least",
      text: t("gp.try.least"),
      found: (s) => {
        const { turned, least } = readingsOf(s);
        return (
          s.shape === "prism" && turned !== undefined && Math.abs(s.angle - least.angle) <= 0.75
        );
      },
      why: (s) => {
        const r = readingsOf(s);
        return t("gp.try.least.why", {
          by: degrees(r.turned ?? 0),
          inside: degrees(r.next ?? 0),
        });
      },
    },
    {
      id: "depth",
      text: t("gp.try.depth"),
      found: (s) => s.shape === "pin" && s.angle === 0,
      why: (s) =>
        t("gp.try.depth.why", {
          mm: (readingsOf(s).depth ?? 0).toFixed(1),
          n: indexOf(s).toFixed(2),
        }),
    },
  ],
  why: t("gp.why"),
  timeNote: t("gp.time.slowed"),
  hint: t("gp.figure.hint"),
  readout: (s) => {
    const { next, depth } = readingsOf(s);
    if (depth !== undefined)
      return t("gp.readout.pin", { i: degrees(s.angle), mm: depth.toFixed(1) });
    return next === undefined
      ? t("gp.readout.none", { shape: shapeName(s), i: degrees(s.angle) })
      : t("gp.readout", { shape: shapeName(s), i: degrees(s.angle), r: degrees(next) });
  },
  encode: (s) => ({
    i: s.angle.toFixed(1),
    of: s.shape,
    light: String(s.light),
    in: s.material,
    round: s.round,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const raw = p.get("i");
    const angle = raw === null ? Number.NaN : Number(raw);
    return fitted({
      angle: Number.isFinite(angle) ? snap(angle, ANGLE) : initial.angle,
      shape: SHAPES.find((x) => x === p.get("of")) ?? initial.shape,
      light: LIGHTS.find((x) => String(x) === p.get("light")) ?? initial.light,
      material: MATERIALS.find((x) => x === p.get("in")) ?? initial.material,
      round: ROUNDS.find((x) => x === p.get("round")) ?? initial.round,
    });
  },
  same: (a, b) =>
    a.angle === b.angle &&
    a.shape === b.shape &&
    a.light === b.light &&
    a.material === b.material &&
    a.round === b.round &&
    Boolean(a.unmarked) === Boolean(b.unmarked),
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => (
    <GlassInside
      setup={ctx.state}
      next={readingsOf(ctx.state).next}
      angles={Boolean(ctx.layers.angles)}
      paused={ctx.paused}
      still={ctx.still}
      onAngle={(angle) => ctx.set({ ...ctx.state, angle: snap(angle, ANGLE) })}
      words={IN_WORDS}
    />
  ),
};

export function GlassAndPrism() {
  return <SimulationScreen sim={GLASS_AND_PRISM} />;
}
