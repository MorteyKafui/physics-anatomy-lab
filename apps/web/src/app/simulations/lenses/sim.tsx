"use client";

import { LensesFigure, LensInside } from "@pa/apparatus/lenses";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";
import { useEffect, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { happensOf, LENS_CASES } from "./cases";
import {
  blurCurve,
  blurTop,
  drawnImage,
  FOCAL,
  focused,
  INITIAL,
  LETTER_HEIGHT,
  OBJECT,
  OPENING,
  placeCurve,
  readingsOf,
  SCREEN,
  straightCurve,
  type LensState,
} from "./model";
import { LENS_PUZZLES } from "./puzzles";
import { LENS_WALK } from "./walk";

const cm = (v: number) => `${v.toFixed(1)} cm`;
const dioptres = (p: number) => `${p.toFixed(1).replace("-", "−")} D`;
const percent = (share: number) => {
  const p = share * 100;
  return p < 10 ? p.toFixed(1) : p.toFixed(0);
};

/** The bench, with what its two buttons do. */
function Figure({ ctx }: { ctx: FigureContext<LensState> }) {
  const { state, set, actions, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const covers = actions.cover ?? 0;
  const covered = useRef(covers);
  useEffect(() => {
    if (covered.current === covers) return;
    covered.current = covers;
    const half = !latest.current.half;
    set({ ...latest.current, half });
    say(t(half ? "le.said.covered" : "le.said.open"));
  }, [covers, set, say]);

  const focuses = actions.focus ?? 0;
  const focusedAt = useRef(focuses);
  useEffect(() => {
    if (focusedAt.current === focuses) return;
    focusedAt.current = focuses;
    const screen = focused(latest.current);
    if (screen === undefined) {
      const { image } = readingsOf(latest.current);
      say(
        t(
          latest.current.focalLength < 0
            ? "le.said.thin"
            : image !== undefined && image > 0
              ? "le.said.off"
              : "le.said.none",
        ),
      );
      return;
    }
    set({ ...latest.current, screen });
    say(t("le.said.focus", { cm: screen.toFixed(1) }));
  }, [focuses, set, say]);

  return (
    <LensesFigure
      setup={state}
      layers={{ rays: Boolean(ctx.layers.beam), labels: Boolean(ctx.layers.labels) }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("le.figure.label")}
      valueText={t("le.figure.value", { cm: state.screen.toFixed(1) })}
      onScreen={(screen) => set({ ...latest.current, screen: snap(screen, SCREEN) })}
      onObject={(object) => set({ ...latest.current, object: snap(object, OBJECT) })}
      onCover={() => ctx.act("cover")}
    />
  );
}

const IN_WORDS = {
  side: t("le.in.side"),
  taller: (n: string) => t("le.in.taller", { n }),
  front: t("le.in.front"),
  focus: t("le.in.focus"),
  f: t("le.in.f"),
  twice: t("le.in.twice"),
  picture: t("le.in.picture"),
  unreal: t("le.in.unreal"),
  unrealShort: t("le.in.unrealShort"),
};

/** What the screen shows, in words. */
const kindOf = (s: LensState) => {
  const r = readingsOf(s);
  if (r.image === undefined) return t("le.read.kind.level");
  if (r.image < 0) return t("le.read.kind.unreal");
  if (r.sharp) return t("le.read.kind.sharp");
  return t(s.screen < r.image ? "le.read.kind.near" : "le.read.kind.far");
};

export const LENSES: Simulation<LensState> = {
  id: "lenses",
  name: t("le.name"),
  subtitle: t("le.on"),
  colour: "var(--pa-topic-light)",
  question: t("le.question"),
  lead: t("le.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("le.time.slowed"),
  cases: LENS_CASES,
  happens: happensOf,
  controls: [
    {
      kind: "number",
      id: "screen",
      label: t("le.screen"),
      unit: t("le.unit.cm"),
      unitName: t("le.unit.cmName"),
      spec: SCREEN,
      get: (s) => s.screen,
      set: (s, screen) => ({ ...s, screen: snap(screen, SCREEN) }),
    },
    {
      kind: "number",
      id: "object",
      label: t("le.object"),
      unit: t("le.unit.cm"),
      unitName: t("le.unit.cmName"),
      spec: OBJECT,
      get: (s) => s.object,
      set: (s, object) => ({ ...s, object: snap(object, OBJECT) }),
    },
    {
      kind: "choice",
      id: "shape",
      label: t("le.shape"),
      options: [
        { value: "thick", label: t("le.shape.thick") },
        { value: "thin", label: t("le.shape.thin") },
      ],
      note: (s) => t(s.focalLength < 0 ? "le.shape.thin.note" : "le.shape.thick.note"),
      get: (s) => (s.focalLength < 0 ? "thin" : "thick"),
      set: (s, shape) => ({
        ...s,
        focalLength: (shape === "thin" ? -1 : 1) * Math.abs(s.focalLength),
      }),
    },
    {
      kind: "choice",
      id: "focal",
      label: t("le.focal"),
      options: FOCAL.map((f) => ({ value: String(f), label: `${f} cm` })),
      note: (s) => t("le.focal.note", { p: dioptres(readingsOf(s).power) }),
      get: (s) => String(Math.abs(s.focalLength)),
      set: (s, f) => ({ ...s, focalLength: Math.sign(s.focalLength) * Number(f) }),
    },
    {
      kind: "number",
      id: "opening",
      label: t("le.opening"),
      unit: t("le.unit.cm"),
      unitName: t("le.unit.cmName"),
      spec: OPENING,
      note: (s) => t("le.opening.note", { light: percent(readingsOf(s).light) }),
      get: (s) => s.opening,
      set: (s, opening) => ({ ...s, opening: snap(opening, OPENING) }),
    },
  ],
  actions: [
    { id: "cover", label: t("le.cover") },
    { id: "focus", label: t("le.focus"), after: "sharp" },
  ],
  layers: [
    {
      id: "rays",
      label: t("le.tool.rays"),
      on: true,
      tool: { icon: "waves", does: t("le.tool.rays.does") },
    },
    {
      id: "drawn",
      label: t("le.tool.drawn"),
      on: false,
      tool: { icon: "ruler", does: t("le.tool.drawn.does") },
    },
    { id: "beam", label: t("le.layer.beam"), on: true },
    { id: "labels", label: t("le.layer.labels"), on: false },
  ],
  legend: [
    { group: "raybox", letter: "A", label: t("le.part.raybox") },
    { group: "lens", letter: "B", label: t("le.part.lens") },
    { group: "screen", letter: "C", label: t("le.part.screen") },
    { group: "rule", letter: "D", label: t("le.part.rule") },
  ],
  watch: (s) => ({ value: (readingsOf(s).blur * 10).toFixed(1), unit: t("le.watch") }),
  readings: (s) => {
    const r = readingsOf(s);
    return [
      {
        id: "image",
        label: t("le.read.image"),
        value:
          r.image === undefined
            ? t("le.read.none")
            : r.image > 0
              ? cm(r.image)
              : t("le.read.behind", { cm: Math.abs(r.image).toFixed(1) }),
      },
      {
        id: "times",
        label: t("le.read.times"),
        value: r.times === undefined ? t("le.read.none") : r.times.toFixed(2),
      },
      {
        id: "height",
        label: t("le.read.height"),
        value: r.times === undefined ? t("le.read.none") : cm(r.times * LETTER_HEIGHT),
      },
      {
        id: "range",
        label: t("le.read.range"),
        value: r.range
          ? t("le.read.fromTo", { from: r.range.from.toFixed(1), to: r.range.to.toFixed(1) })
          : t("le.read.none"),
      },
      { id: "power", label: t("le.read.power"), value: dioptres(r.power) },
      { id: "light", label: t("le.read.light"), value: `${percent(r.light)}%` },
      { id: "kind", label: t("le.read.kind"), value: kindOf(s), status: true },
    ];
  },
  graphs: [
    {
      id: "blur",
      name: t("le.blur.name"),
      title: t("le.blur.title"),
      xLabel: t("le.blur.x"),
      yLabel: t("le.blur.y"),
      xMax: 50,
      yMax: blurTop,
      line: blurCurve,
      point: (s) => [s.screen, readingsOf(s).blur * 10],
      curve: (s) => `${s.object} ${s.focalLength} ${s.opening}`,
      caption: () => t("le.blur.caption"),
      label: (s) =>
        t("le.blur.label", {
          x: s.screen.toFixed(1),
          y: (readingsOf(s).blur * 10).toFixed(1),
        }),
    },
    {
      id: "place",
      name: t("le.place.name"),
      title: t("le.place.title"),
      xLabel: t("le.place.x"),
      yLabel: t("le.place.y"),
      xMax: 42,
      yMax: 60,
      line: placeCurve,
      point: (s) => [s.object, drawnImage(s) ?? Number.NaN],
      curve: (s) => String(s.focalLength),
      caption: (s) => t(s.focalLength < 0 ? "le.place.thin" : "le.place.caption"),
      label: (s) => {
        const image = drawnImage(s);
        return image !== undefined
          ? t(s.focalLength < 0 ? "le.place.label.thin" : "le.place.label", {
              x: s.object.toFixed(1),
              y: image.toFixed(1),
            })
          : t("le.place.none", { x: s.object.toFixed(1) });
      },
    },
    {
      id: "straight",
      name: t("le.straight.name"),
      title: t("le.straight.title"),
      xLabel: t("le.straight.x"),
      yLabel: t("le.straight.y"),
      xMax: 0.11,
      yMax: 0.11,
      line: straightCurve,
      point: (s) => {
        const image = drawnImage(s);
        return [1 / s.object, image === undefined ? Number.NaN : 1 / image];
      },
      curve: (s) => String(s.focalLength),
      caption: (s) =>
        t(s.focalLength < 0 ? "le.straight.thin" : "le.straight.caption", {
          p: Math.abs(1 / s.focalLength).toFixed(3),
        }),
      label: (s) =>
        t(s.focalLength < 0 ? "le.straight.label.thin" : "le.straight.label", {
          p: Math.abs(1 / s.focalLength).toFixed(3),
        }),
    },
  ],
  puzzles: LENS_PUZZLES,
  walk: LENS_WALK,
  prompts: [
    {
      id: "sharp",
      text: t("le.try.sharp"),
      found: (s) => readingsOf(s).sharp,
      why: (s) => t("le.try.sharp.why", { cm: s.screen.toFixed(1) }),
    },
    {
      id: "half",
      text: t("le.try.half"),
      found: (s) => s.half && readingsOf(s).sharp,
      why: () => t("le.try.half.why"),
    },
    {
      id: "bigger",
      text: t("le.try.bigger"),
      found: (s) => {
        const r = readingsOf(s);
        return r.sharp && (r.times ?? 0) >= 2;
      },
      why: (s) =>
        t("le.try.bigger.why", {
          u: s.object.toFixed(1),
          times: (readingsOf(s).times ?? 0).toFixed(1),
          f: s.focalLength,
          two: 2 * s.focalLength,
        }),
    },
    {
      id: "none",
      text: t("le.try.none"),
      found: (s) => s.focalLength > 0 && s.object <= s.focalLength,
      why: (s) => t("le.try.none.why", { u: s.object.toFixed(1), f: s.focalLength }),
    },
    {
      id: "deep",
      text: t("le.try.deep"),
      found: (s) => {
        const { range } = readingsOf(s);
        return range !== undefined && range.to - range.from >= 5;
      },
      why: (s) => {
        const { range, light } = readingsOf(s);
        return t("le.try.deep.why", {
          from: (range?.from ?? 0).toFixed(1),
          to: (range?.to ?? 0).toFixed(1),
          light: percent(light),
        });
      },
    },
    {
      id: "thin",
      text: t("le.try.thin"),
      found: (s, before) =>
        s.focalLength < 0 &&
        before.some((b) => b.focalLength < 0 && Math.abs(b.object - s.object) >= 10),
      why: (s) => {
        const { image } = readingsOf(s);
        return t("le.try.thin.why", {
          u: s.object.toFixed(1),
          v: Math.abs(image ?? 0).toFixed(1),
          tall: ((Math.abs(image ?? 0) / s.object) * LETTER_HEIGHT).toFixed(1),
          whole: LETTER_HEIGHT.toFixed(1),
        });
      },
    },
  ],
  why: t("le.why"),
  timeNote: t("le.time.slowed"),
  hint: t("le.figure.hint"),
  readout: (s) => {
    const { image } = readingsOf(s);
    return image !== undefined && image > 0
      ? t("le.readout", { u: s.object.toFixed(1), v: image.toFixed(1) })
      : t("le.readout.none", { u: s.object.toFixed(1) });
  },
  encode: (s) => ({
    u: s.object.toFixed(1),
    f: String(s.focalLength),
    s: s.screen.toFixed(1),
    open: s.opening.toFixed(1),
    half: s.half ? "1" : "0",
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (key: string) => {
      const raw = p.get(key);
      const v = raw === null ? Number.NaN : Number(raw);
      return Number.isFinite(v) ? v : undefined;
    };
    const [u, f, s, open] = ["u", "f", "s", "open"].map(num);
    return {
      object: u === undefined ? initial.object : snap(u, OBJECT),
      focalLength: FOCAL.flatMap((x) => [x, -x]).find((x) => x === f) ?? initial.focalLength,
      screen: s === undefined ? initial.screen : snap(s, SCREEN),
      opening: open === undefined ? initial.opening : snap(open, OPENING),
      half: p.get("half") === "1",
    };
  },
  same: (a, b) =>
    a.object === b.object &&
    a.focalLength === b.focalLength &&
    a.screen === b.screen &&
    a.opening === b.opening &&
    a.half === b.half,
  figure: (ctx) => <Figure ctx={ctx} />,
  inside: (ctx) => (
    <LensInside
      setup={ctx.state}
      image={readingsOf(ctx.state).image}
      rays={Boolean(ctx.layers.rays)}
      drawn={Boolean(ctx.layers.drawn)}
      paused={ctx.paused}
      still={ctx.still}
      words={IN_WORDS}
    />
  ),
};

export function Lenses() {
  return <SimulationScreen sim={LENSES} />;
}
