"use client";

import { RippleFigure, type RippleHandle } from "@pa/apparatus/ripple-tank";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";
import { longWaveSpeed, wallAt } from "@pa/physics";
import { useEffect, useMemo, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { Control, FigureContext, Graph, Reading, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  acrossCurve,
  ALONG,
  alongCurve,
  APART,
  BETWEEN,
  bendCurve,
  bendingOf,
  betweenOf,
  corkAt,
  DEPTH,
  depthCurve,
  edgeCurve,
  edgeOf,
  focusOf,
  FREQUENCY,
  initialOf,
  INITIAL,
  isLoud,
  isQuiet,
  LOOKS,
  makerOf,
  OVER,
  overOf,
  pairOf,
  pastBarrier,
  RADIUS,
  readAt,
  readingsOf,
  SIDE,
  SLANT,
  speedCurve,
  tankOf,
  TURN,
  waveOf,
  WIDTH,
  type Look,
  type RippleState,
  type Shape,
  type Source,
} from "./model";
import { RIPPLE_PUZZLES } from "./puzzles";
import { RIPPLE_WALK } from "./walk";

const percent = (level: number) => (level * 100).toFixed(0);
const signed = (v: number) => v.toFixed(1).replace("-", "−");
const degrees = (radians: number) => (radians * 180) / Math.PI;
const cmOf = (metres: number) => (metres * 100).toFixed(2);

const LINE_WORDS = {
  waves: (n: string) => t("rk.line.waves", { n }),
  measured: (n: number, cm: string) =>
    t(n === 1 ? "rk.line.measured1" : "rk.line.measured", { n, cm }),
};

/** What a look's yellow grip changes: where it is on the water, and the set-up it asks for. */
interface Grip {
  readonly name: MessageKey;
  readonly key: "apart" | "turn" | "slant" | "width";
  readonly spec: NumberSpec;
  readonly at: (s: RippleState) => readonly [number, number];
  readonly to: (s: RippleState, x: number, y: number) => number;
}
const GRIPS: Record<Look, Grip> = {
  meet: {
    name: "rk.figure.apart",
    key: "apart",
    spec: APART,
    at: (s) => pairOf(s)![0],
    to: (_, __, y) => 200 * y,
  },
  bounce: {
    name: "rk.figure.turn",
    key: "turn",
    spec: TURN,
    at: (s) => {
      const { thing } = tankOf(s);
      return thing?.kind === "wall" ? wallAt(thing, 1).at : [0, 0];
    },
    to: (s, x, y) => {
      const { thing } = tankOf(s);
      const [mx, my] = thing?.kind === "wall" ? thing.middle : [0, 0];
      return degrees(Math.atan2(x - mx, y - my));
    },
  },
  bend: {
    name: "rk.figure.slant",
    key: "slant",
    spec: SLANT,
    at: (s) => {
      const a = (s.slant * Math.PI) / 180;
      return [-0.09 * Math.sin(a), 0.09 * Math.cos(a)];
    },
    to: (_, x, y) => degrees(Math.atan2(-x, y)),
  },
  spread: {
    name: "rk.figure.width",
    key: "width",
    spec: WIDTH,
    at: (s) => {
      const { thing } = tankOf(s);
      return thing?.kind === "barrier" ? [thing.x, thing.gaps[0]!.to] : [0, 0];
    },
    to: (s, _, y) => 2 * (100 * y - (s.gaps === 2 ? betweenOf(s) / 2 : 0)),
  },
};

function Figure({ ctx }: { ctx: FigureContext<RippleState> }) {
  const { state, set, actions, say } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const switches = actions.motor ?? 0;
  const switched = useRef(switches);
  useEffect(() => {
    if (switched.current === switches) return;
    switched.current = switches;
    const on = !latest.current.on;
    set({ ...latest.current, on });
    say(t(on ? "rk.said.on" : "rk.said.off"));
  }, [switches, set, say]);

  const tank = useMemo(() => tankOf(state), [state]);
  const cork = corkAt(state);
  const grip = GRIPS[state.look];
  const handles: RippleHandle[] = [
    {
      id: "cork",
      name: t("rk.figure.cork"),
      words: t("rk.figure.cork.value", { along: state.along.toFixed(1), side: signed(state.side) }),
      at: cork,
      value: state.side,
      limits: [SIDE.min, SIDE.max],
      upright: true,
    },
  ];
  const held = state.look !== "meet" || state.source === "two";
  if (held)
    handles.push({
      id: "main",
      name: t(grip.name),
      words: t(grip.key === "apart" || grip.key === "width" ? "rk.figure.cm" : "rk.figure.deg", {
        v: state[grip.key],
      }),
      at: grip.at(state),
      value: state[grip.key],
      limits: [grip.spec.min, grip.spec.max],
      upright: grip.key === "apart" || grip.key === "width",
    });
  const change = (next: RippleState) => {
    if (!same(latest.current, next)) set(next);
  };
  const turnTo = (value: number) => {
    const s = latest.current;
    const { key, spec } = GRIPS[s.look];
    change({ ...s, [key]: snap(value, spec) });
  };
  return (
    <RippleFigure
      tank={tank}
      on={state.on}
      speed={`${state.frequency.toFixed(1)} Hz`}
      cork={cork}
      rate={ctx.rate}
      paused={ctx.paused}
      still={ctx.still}
      layers={{
        rays: Boolean(ctx.layers.rays),
        ruler: Boolean(ctx.layers.ruler),
        labels: Boolean(ctx.layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("rk.figure.label")}
      words={LINE_WORDS}
      handles={handles}
      onMove={(id, [x, y]) => {
        const s = latest.current;
        if (id === "main") return turnTo(GRIPS[s.look].to(s, x, y));
        const { along, side } = readAt([x, y]);
        change({ ...s, along: snap(along, ALONG), side: snap(side, SIDE) });
      }}
      onNudge={(id, right, away, large) => {
        const s = latest.current;
        if (id === "main") {
          const { key, spec } = GRIPS[s.look];
          return turnTo(s[key] + (right + away) * (large ? spec.coarse : spec.fine));
        }
        const by = large ? 2 : 0.2;
        change({
          ...s,
          along: snap(s.along + right * by, ALONG),
          side: snap(s.side + away * by, SIDE),
        });
      }}
      onMotor={() => ctx.act("motor")}
    />
  );
}

const NUMBERS = [
  "frequency",
  "depth",
  "apart",
  "turn",
  "radius",
  "over",
  "slant",
  "width",
  "between",
  "along",
  "side",
] as const;
const CHOICES = ["look", "source", "sent", "wall", "gaps", "on"] as const;
const same = (a: RippleState, b: RippleState) =>
  [...NUMBERS, ...CHOICES].every((key) => a[key] === b[key]);

// ---------- what can be changed ----------
type Numbered = (typeof NUMBERS)[number];
const SPECS: Record<Numbered, readonly [NumberSpec, "hz" | "mm" | "cm" | "deg"]> = {
  frequency: [FREQUENCY, "hz"],
  depth: [DEPTH, "mm"],
  apart: [APART, "cm"],
  turn: [TURN, "deg"],
  radius: [RADIUS, "cm"],
  over: [OVER, "mm"],
  slant: [SLANT, "deg"],
  width: [WIDTH, "cm"],
  between: [BETWEEN, "cm"],
  along: [ALONG, "cm"],
  side: [SIDE, "cm"],
};
const number = (key: Numbered, note?: (s: RippleState) => string): Control<RippleState> => {
  const [spec, unit] = SPECS[key];
  return {
    kind: "number",
    id: key,
    label: t(`rk.${key}` as MessageKey),
    unit: t(`rk.unit.${unit}` as MessageKey),
    unitName: t(`rk.unit.${unit}Name` as MessageKey),
    spec,
    ...(note && { note }),
    get: (s) => s[key],
    set: (s, value) => ({ ...s, [key]: snap(value, spec) }),
  };
};
const LOOK: Control<RippleState> = {
  kind: "choice",
  id: "look",
  label: t("rk.look"),
  long: true,
  options: LOOKS.map((value) => ({ value, label: t(`rk.look.${value}`) })),
  get: (s) => s.look,
  // The water and the motor stay as they are; the cork goes to where that look starts.
  set: (s, look) => {
    const { along, side } = initialOf(look as Look);
    return s.look === look ? s : { ...s, look: look as Look, along, side };
  },
};
const source = (options: readonly Source[]): Control<RippleState> => ({
  kind: "choice",
  id: "source",
  label: t("rk.source"),
  options: options.map((value) => ({ value, label: t(`rk.source.${value}`) })),
  note: (s) => t(`rk.source.note.${makerOf(s)}`),
  get: makerOf,
  set: (s, value) =>
    s.look === "meet"
      ? { ...s, source: value as Source }
      : { ...s, sent: value === "one" ? "one" : "bar" },
});
const CORK = [number("along"), number("side")];
const WATER = [number("frequency"), number("depth")];
const CONTROLS: Record<Look, readonly Control<RippleState>[]> = {
  meet: [
    LOOK,
    source(["two", "one", "bar"]),
    ...CORK,
    ...WATER,
    number("apart", (s) => (s.source === "two" ? "" : t("rk.apart.none"))),
  ],
  bounce: [
    LOOK,
    {
      kind: "choice",
      id: "wall",
      label: t("rk.wall"),
      options: (["flat", "hollow", "bulging"] as const).map((value) => ({
        value,
        label: t(`rk.wall.${value}`),
      })),
      get: (s) => s.wall,
      set: (s, wall) => ({ ...s, wall: wall as Shape }),
    },
    number("turn"),
    number("radius", (s) => (s.wall === "flat" ? t("rk.radius.none") : "")),
    source(["bar", "one"]),
    ...CORK,
    ...WATER,
  ],
  bend: [
    LOOK,
    number("over", (s) => (overOf(s) < s.depth ? "" : t("rk.over.none"))),
    number("slant"),
    ...WATER,
    ...CORK,
  ],
  spread: [
    LOOK,
    {
      kind: "choice",
      id: "gaps",
      label: t("rk.gaps"),
      options: ["1", "2"].map((value) => ({ value, label: t(`rk.gaps.${value}` as MessageKey) })),
      get: (s) => String(s.gaps),
      set: (s, gaps) => ({ ...s, gaps: gaps === "2" ? 2 : 1 }),
    },
    number("width", (s) =>
      s.trap ? "" : t("rk.width.note", { n: (s.width / (waveOf(s).length * 100)).toFixed(1) }),
    ),
    number("between", (s) =>
      s.gaps === 1
        ? t("rk.between.none")
        : betweenOf(s) > s.between
          ? t("rk.between.wide", { cm: betweenOf(s) })
          : "",
    ),
    source(["bar", "one"]),
    ...CORK,
    ...WATER,
  ],
};

// ---------- the graphs ----------
/** All a line of heights depends on, besides where along it the cork is. */
const pattern = (s: RippleState) => JSON.stringify({ ...s, along: 0, side: 0 });
const ACROSS: Graph<RippleState> = {
  id: "across",
  name: t("rk.across.name"),
  title: t("rk.across.title"),
  xLabel: t("rk.graph.x.side"),
  yLabel: t("rk.graph.y.level"),
  xMin: SIDE.min,
  xMax: SIDE.max,
  // Little comes through a narrow gap: drawn to the bar's own height it would be a flat line.
  yMax: (s) => (s.look !== "spread" ? 2.2 : s.width > 2 ? 1.6 : s.width > 1 ? 0.8 : 0.5),
  line: acrossCurve,
  point: (s) => [s.side, readingsOf(s).level],
  curve: (s) => `${pattern(s)} ${s.along}`,
  caption: () => t("rk.across.caption"),
  label: (s) => t("rk.across.label", { x: signed(s.side), y: percent(readingsOf(s).level) }),
};
const ALONGS: Graph<RippleState> = {
  id: "along",
  name: t("rk.alongs.name"),
  title: t("rk.alongs.title"),
  xLabel: t("rk.graph.x.along"),
  yLabel: t("rk.graph.y.level"),
  xMin: ALONG.min,
  xMax: ALONG.max,
  yMax: (s) => (s.wall === "hollow" ? 4.5 : 2.4),
  line: alongCurve,
  point: (s) => [s.along, readingsOf(s).level],
  curve: (s) => `${pattern(s)} ${s.side}`,
  caption: () => t("rk.alongs.caption"),
  label: (s) => t("rk.alongs.label", { x: s.along.toFixed(1), y: percent(readingsOf(s).level) }),
};
const SPEEDS: Graph<RippleState> = {
  id: "speeds",
  name: t("rk.speeds.name"),
  title: t("rk.speeds.title"),
  xLabel: t("rk.speeds.x"),
  yLabel: t("rk.speeds.y"),
  xMax: 20,
  yMax: 36,
  line: speedCurve,
  point: (s) => [s.frequency, waveOf(s).speed * 100],
  curve: (s) => String(s.depth),
  caption: () => t("rk.speeds.caption"),
  label: (s) => t("rk.speeds.label", { x: s.frequency, y: (waveOf(s).speed * 100).toFixed(1) }),
};
const DEPTHS: Graph<RippleState> = {
  id: "depths",
  name: t("rk.depths.name"),
  title: t("rk.depths.title"),
  xLabel: t("rk.depths.x"),
  yLabel: t("rk.depths.y"),
  xMax: 12,
  yMax: 32,
  line: depthCurve,
  point: (s) => [overOf(s), bendingOf(s).shallow.speed * 100],
  curve: (s) => String(s.frequency),
  caption: () => t("rk.depths.caption"),
  label: (s) =>
    t("rk.depths.label", { x: overOf(s), y: (bendingOf(s).shallow.speed * 100).toFixed(1) }),
};
const ANGLES: Graph<RippleState> = {
  id: "angles",
  name: t("rk.angles.name"),
  title: t("rk.angles.title"),
  xLabel: t("rk.angles.x"),
  yLabel: t("rk.angles.y"),
  xMax: 60,
  yMax: 62,
  line: bendCurve,
  point: (s) => [s.slant, degrees(bendingOf(s).out)],
  curve: (s) => `${s.frequency} ${s.depth} ${overOf(s)}`,
  caption: () => t("rk.angles.caption"),
  label: (s) => t("rk.angles.label", { x: s.slant, y: degrees(bendingOf(s).out).toFixed(1) }),
};
const EDGES: Graph<RippleState> = {
  id: "edges",
  name: t("rk.edges.name"),
  title: t("rk.edges.title"),
  xLabel: t("rk.edges.x"),
  yLabel: t("rk.edges.y"),
  xMax: 8,
  yMax: 95,
  line: edgeCurve,
  point: (s) => [s.width, edgeOf(s) ?? 90],
  curve: (s) => `${s.frequency} ${s.depth}`,
  caption: () => t("rk.edges.caption"),
  label: (s) => t("rk.edges.label", { x: s.width, y: (edgeOf(s) ?? 90).toFixed(0) }),
};
const GRAPHS: Record<Look, Simulation<RippleState>["graphs"]> = {
  meet: [ACROSS, SPEEDS],
  bounce: [ALONGS, ACROSS, SPEEDS],
  bend: [ANGLES, DEPTHS, SPEEDS],
  spread: [ACROSS, EDGES, SPEEDS],
};

// ---------- something to find ----------
const waves = (s: RippleState) => (readingsOf(s).waves ?? 0).toFixed(1);
const quietLines = (s: RippleState) => readingsOf(s).quiet ?? 0;
const fewerLines = (s: RippleState, before: readonly RippleState[]) =>
  before.findLast(
    (b) => b.look === "meet" && b.source === "two" && quietLines(s) >= quietLines(b) + 4,
  );
/** Waves at least twice as quick before, or now, in water as deep, at nearly the same speed. */
const steady = (s: RippleState, before: readonly RippleState[]) =>
  before.some((b) => {
    const [slow, quick] = b.frequency < s.frequency ? [b, s] : [s, b];
    return (
      b.look === "meet" &&
      b.depth === s.depth &&
      slow.frequency <= 5.5 &&
      quick.frequency >= 9.5 &&
      Math.abs(waveOf(slow).speed / waveOf(quick).speed - 1) < 0.025
    );
  });
const facing = (s: RippleState) => s.look === "bounce" && s.on && s.sent === "bar" && s.turn <= 2;
const beforeWall = (s: RippleState) => corkAt(s)[0] < 0.07;

const PROMPTS: Record<Look, Simulation<RippleState>["prompts"]> = {
  meet: [
    {
      id: "quiet",
      text: t("rk.try.quiet"),
      found: (s) => s.look === "meet" && isQuiet(s),
      why: (s) => t("rk.try.quiet.why", { n: waves(s) }),
    },
    {
      id: "loud",
      text: t("rk.try.loud"),
      found: (s) => s.look === "meet" && isLoud(s),
      why: (s) => t("rk.try.loud.why", { level: percent(readingsOf(s).level) }),
    },
    {
      id: "lines",
      text: t("rk.try.lines"),
      found: (s, before) =>
        s.look === "meet" && s.source === "two" && fewerLines(s, before) !== undefined,
      why: (s, before) =>
        t("rk.try.lines.why", { from: quietLines(fewerLines(s, before) ?? s), to: quietLines(s) }),
    },
    {
      id: "steady",
      text: t("rk.try.steady"),
      found: (s, before) => s.look === "meet" && steady(s, before),
      why: (s) => t("rk.try.steady.why", { d: s.depth, v: (waveOf(s).speed * 100).toFixed(0) }),
    },
  ],
  bounce: [
    {
      id: "right",
      text: t("rk.try.right"),
      found: (s) => s.look === "bounce" && s.wall === "flat" && s.on && Math.abs(s.turn - 45) <= 1,
      why: () => t("rk.try.right.why"),
    },
    {
      id: "still",
      text: t("rk.try.still"),
      found: (s) =>
        facing(s) &&
        s.wall === "flat" &&
        beforeWall(s) &&
        Math.abs(s.side) <= 6 &&
        readingsOf(s).level < 0.35,
      why: (s) => t("rk.try.still.why", { cm: (waveOf(s).length * 50).toFixed(1) }),
    },
    {
      id: "focus",
      text: t("rk.try.focus"),
      found: (s) => facing(s) && s.wall === "hollow" && beforeWall(s) && readingsOf(s).level > 3,
      why: (s) =>
        t("rk.try.focus.why", {
          cm: (26 - s.along).toFixed(1),
          focus: focusOf(s),
        }),
    },
  ],
  bend: [
    {
      id: "slow",
      text: t("rk.try.slow"),
      found: (s) => {
        if (s.look !== "bend" || !s.on) return false;
        const { deep, shallow } = bendingOf(s);
        return shallow.length <= 0.75 * deep.length;
      },
      why: (s) => {
        const { deep, shallow } = bendingOf(s);
        return t("rk.try.slow.why", { one: cmOf(deep.length), two: cmOf(shallow.length) });
      },
    },
    {
      id: "turned",
      text: t("rk.try.turned"),
      found: (s) => s.look === "bend" && s.on && s.slant - degrees(bendingOf(s).out) >= 15,
      why: (s) => t("rk.try.turned.why", { i: s.slant, r: degrees(bendingOf(s).out).toFixed(0) }),
    },
    {
      id: "straight",
      text: t("rk.try.straight"),
      found: (s) => {
        if (s.look !== "bend" || !s.on || s.slant !== 0) return false;
        const { deep, shallow } = bendingOf(s);
        return shallow.speed < 0.95 * deep.speed;
      },
      why: () => t("rk.try.straight.why"),
    },
  ],
  spread: [
    {
      id: "ring",
      text: t("rk.try.ring"),
      found: (s) => s.look === "spread" && s.on && s.gaps === 1 && s.width <= 52 * waveOf(s).length,
      why: (s) => t("rk.try.ring.why", { a: s.width, cm: cmOf(waveOf(s).length) }),
    },
    {
      id: "shadow",
      text: t("rk.try.shadow"),
      found: (s) =>
        s.look === "spread" && s.on && s.gaps === 1 && s.width >= 300 * waveOf(s).length,
      why: (s) =>
        t("rk.try.shadow.why", {
          n: (s.width / (100 * waveOf(s).length)).toFixed(1),
          angle: (edgeOf(s) ?? 90).toFixed(0),
        }),
    },
    {
      id: "stripe",
      text: t("rk.try.stripe"),
      found: (s) => s.look === "spread" && s.gaps === 2 && isQuiet(s),
      why: (s) => t("rk.try.stripe.why", { n: waves(s) }),
    },
  ],
};

function readingsFor(s: RippleState): readonly Reading[] {
  const r = readingsOf(s);
  const list: Reading[] = [];
  const add = (id: string, value: string) =>
    list.push({ id, label: t(`rk.read.${id}` as MessageKey), value });
  add("speed", `${(r.wave.speed * 100).toFixed(1)} cm/s`);
  add("length", `${cmOf(r.wave.length)} cm`);
  add("school", `${(longWaveSpeed(s.depth / 1000) * 100).toFixed(1)} cm/s`);
  add("group", `${(r.wave.group * 100).toFixed(1)} cm/s`);
  add("fade", `${percent(1 - Math.exp(-r.wave.fade / 10))}%`);
  if (s.look === "bend") {
    const b = bendingOf(s);
    add("over", `${(b.shallow.speed * 100).toFixed(1)} cm/s`);
    add("overLength", `${cmOf(b.shallow.length)} cm`);
    add("out", `${degrees(b.out).toFixed(1)}°`);
    add("back", `${percent(Math.abs(b.back))}%`);
  } else add("level", `${percent(r.level)}%`);
  if (s.look === "bounce")
    add("focus", s.wall === "hollow" ? `${focusOf(s).toFixed(1)} cm` : t("rk.read.none"));
  if (s.look === "spread" && s.gaps === 1) {
    const edge = edgeOf(s);
    add("angle", edge === undefined ? t("rk.read.none") : `${edge.toFixed(1)}°`);
  }
  if (r.waves !== undefined && (s.look === "meet" || pastBarrier(s)))
    add("waves", t("rk.read.wavesValue", { n: r.waves.toFixed(2) }));
  if (r.quiet !== undefined) add("quiet", String(r.quiet));
  return list;
}

/** What stands in the water in each look, in the legend. */
const THING = { bounce: "wall", bend: "glass", spread: "barrier" } as const;

/** The screen for each look: the same tank, with its own controls, graphs and things to find. */
function screenOf(look: Look): Simulation<RippleState> {
  const parts = [
    ["bridge", "motor"],
    ["maker", look === "meet" ? "maker.meet" : "maker"],
    ["tank", "tank"],
    ["cork", "cork"],
    ["lamp", "lamp"],
    ["box", "box"],
    ...(look === "meet" ? [] : [["thing", THING[look]]]),
  ];
  return {
    id: "ripple-tank",
    name: t("rk.name"),
    subtitle: t("rk.on"),
    colour: "var(--pa-topic-waves)",
    question: t(`rk.${look}.question`),
    lead: t(`rk.${look}.lead`),
    initial: initialOf(look),
    rate: 0.1,
    rates: [
      { rate: 0.1, label: t("rk.rate.tenth") },
      { rate: 1 / 30, label: t("rk.rate.thirtieth") },
      { rate: 0.01, label: t("rk.rate.hundredth") },
    ],
    controls: CONTROLS[look],
    happens: happensOf,
    puzzles: RIPPLE_PUZZLES,
    actions: [{ id: "motor", label: t("rk.motor") }],
    layers: [
      {
        id: "ruler",
        label: t("rk.tool.ruler"),
        on: false,
        tool: { icon: "ruler", does: t("rk.tool.ruler.does") },
      },
      {
        id: "rays",
        label: t("rk.tool.rays"),
        on: false,
        tool: { icon: "waves", does: t("rk.tool.rays.does") },
      },
      { id: "labels", label: t("rk.layer.labels"), on: false },
    ],
    legend: parts.map(([group, key], i) => ({
      group: group!,
      letter: String.fromCharCode(65 + i),
      label: t(`rk.part.${key}` as MessageKey),
    })),
    watch: (s) => {
      if (s.look === "bend") {
        const b = bendingOf(s);
        return {
          value: (b.shallow.length * 100).toFixed(1),
          unit: t("rk.watch.bend", { cm: (b.deep.length * 100).toFixed(1) }),
        };
      }
      return {
        value: percent(readingsOf(s).level),
        unit: t(makerOf(s) === "two" ? "rk.watch.two" : "rk.watch.meet"),
      };
    },
    readings: readingsFor,
    graphs: GRAPHS[look],
    walk: RIPPLE_WALK,
    prompts: PROMPTS[look],
    why: t(`rk.why.${look}`),
    timeNote: "",
    hint: (s) => t(s.look !== "meet" || s.source === "two" ? "rk.hint" : "rk.hint.cork"),
    readout: (s) =>
      !s.on
        ? t("rk.readout.off")
        : s.look === "bend"
          ? t("rk.readout.bend", {
              f: s.frequency,
              over: overOf(s),
              cm: cmOf(bendingOf(s).shallow.length),
            })
          : t("rk.readout.level", {
              f: s.frequency,
              d: s.depth,
              level: percent(readingsOf(s).level),
            }),
    encode,
    decode,
    same,
    figure: (ctx) => <Figure ctx={ctx} />,
  };
}

/** Each look's own part of the set-up, and what they all share, by its letters in a link. */
const SHORT: Record<Numbered, string> = {
  frequency: "f",
  depth: "d",
  apart: "s",
  turn: "t",
  radius: "r",
  over: "o",
  slant: "e",
  width: "a",
  between: "b",
  along: "x",
  side: "y",
};
const encode = (s: RippleState): Record<string, string> => ({
  look: s.look,
  by: makerOf(s),
  ...(s.look === "bounce" && { w: s.wall }),
  ...(s.look === "spread" && { n: String(s.gaps) }),
  ...Object.fromEntries(NUMBERS.map((key) => [SHORT[key], String(s[key])])),
  on: s.on ? "1" : "0",
});
function decode(query: string, initial: RippleState): RippleState {
  const p = new URLSearchParams(query);
  const look = LOOKS.find((l) => l === p.get("look")) ?? initial.look;
  const start = look === initial.look ? initial : initialOf(look);
  const by = p.get("by");
  const numbers = Object.fromEntries(
    NUMBERS.map((key) => {
      const raw = p.get(SHORT[key]);
      const v = raw === null ? Number.NaN : Number(raw);
      return [key, Number.isFinite(v) ? snap(v, SPECS[key][0]) : start[key]];
    }),
  ) as Record<Numbered, number>;
  const maker = (["two", "one", "bar"] as const).find((m) => m === by);
  return {
    ...start,
    ...numbers,
    look,
    source: look === "meet" && maker ? maker : start.source,
    sent: look !== "meet" && look !== "bend" && maker === "one" ? "one" : start.sent,
    wall: (["flat", "hollow", "bulging"] as const).find((w) => w === p.get("w")) ?? start.wall,
    gaps: p.get("n") === "2" ? 2 : p.get("n") === "1" ? 1 : start.gaps,
    on: p.get("on") !== "0",
  };
}

const FORMS = {
  meet: screenOf("meet"),
  bounce: screenOf("bounce"),
  bend: screenOf("bend"),
  spread: screenOf("spread"),
};
export const RIPPLE_TANK: Simulation<RippleState> = {
  ...FORMS.meet,
  initial: INITIAL,
  forms: { all: Object.values(FORMS), of: (s) => FORMS[s.look] },
};

export function RippleTank() {
  return <SimulationScreen sim={RIPPLE_TANK} />;
}
