"use client";

import {
  ElectricFieldFigure,
  FieldMap,
  NAMES,
  type FieldSetup,
  type Movable,
} from "@pa/apparatus/electric-field";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electric-field";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";

import { snap, type NumberSpec } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type {
  Control,
  FigureContext,
  Graph,
  NumberControl,
  Reading,
  Simulation,
  TryThis,
} from "../_screen/types";
import { happensOf } from "./happens";
import {
  aloneAt,
  alongRow,
  apart,
  APART,
  arrowsAt,
  between,
  CASE_IDS,
  caseOf,
  CASES,
  CHARGE,
  chargeMarks,
  COUNT,
  EDGE,
  fieldKey,
  forceText,
  formulaAt,
  GAP,
  INITIAL,
  levelOf,
  levelVolts,
  linesOf,
  moved,
  PLACE,
  PLATES_INITIAL,
  probed,
  pushArrows,
  pushOf,
  settled,
  size,
  standing,
  strengthText,
  VOLTS,
  voltsText,
  withApart,
  withCharge,
  type FieldState,
  type Look,
} from "./model";
import { FIELD_PUZZLES } from "./puzzles";
import { FIELD_WALK } from "./walk";

const signed = (q: number) => `${q > 0 ? "+" : ""}${q}`.replace("-", "−");
const setupOf = (s: FieldState): FieldSetup => ({
  spheres: s.look === "spheres" ? standing(s) : [],
  plates: s.look === "plates" ? { gap: s.gap, volts: s.volts } : null,
  probe: s.probe,
});
const readsOf = (s: FieldState) => `${strengthText(size(probed(s)))}, ${voltsText(probed(s).v)}`;

/** Moves a thing from the state as it is now, however fast a finger goes. */
function useMove(ctx: FigureContext<FieldState>) {
  const latest = useRef(ctx.state);
  useEffect(() => {
    latest.current = ctx.state;
  }, [ctx.state]);
  return (what: Movable, x: number, y: number) => {
    const next = moved(latest.current, what, x, y);
    latest.current = next;
    ctx.set(next);
  };
}

const inWords = (s: FieldState, hiding: boolean) =>
  s.look === "plates"
    ? t("ef.label.plates", { v: s.volts, d: s.gap })
    : t("ef.label.spheres", {
        list: standing(s)
          .map((b, i) =>
            hiding ? NAMES[i] : t("ef.label.sphere", { name: NAMES[i]!, q: signed(b.q) }),
          )
          .join(", "),
      });

function Bench({ ctx }: { ctx: FigureContext<FieldState> }) {
  const { state: s } = ctx;
  return (
    <ElectricFieldFigure
      setup={setupOf(s)}
      supply={s.look === "plates" ? `${s.volts} V` : t("ef.supply.off")}
      labels={Boolean(ctx.layers.labels)}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("ef.figure.label", { what: inWords(s, ctx.hiding) })}
      onMove={useMove(ctx)}
    />
  );
}

function Map({ ctx }: { ctx: FigureContext<FieldState> }) {
  const { state: s, layers, hiding } = ctx;
  // The lines take longer than a frame on a slow phone, so what is moved goes first and they follow.
  const late = useDeferredValue(s);
  const key = fieldKey(late);
  const now = fieldKey(s);
  // The key says all that the lines, the levels and the charge depend on.
  /* eslint-disable react-hooks/exhaustive-deps */
  const lines = useMemo(
    () => (layers.lines ? linesOf(late) : { lines: "", heads: [] }),
    [key, layers.lines],
  );
  const levels = useMemo(
    () =>
      layers.volts
        ? levelVolts(late)
            .map((v) => levelOf(late, v))
            .join("")
        : "",
    [key, layers.volts],
  );
  const here = useMemo(
    () => (layers.volts ? levelOf(late, probed(late).v) : ""),
    [key, late.probe.x, late.probe.y, layers.volts],
  );
  const charge = useMemo(() => (layers.marks ? chargeMarks(s) : []), [now, layers.marks]);
  /* eslint-enable react-hooks/exhaustive-deps */
  const arrows = arrowsAt(s);
  return (
    <FieldMap
      setup={setupOf(s)}
      {...lines}
      levels={levels}
      here={here}
      charge={charge}
      arrow={arrows.whole}
      parts={layers.parts ? arrows.parts : []}
      pushes={layers.pushes ? pushArrows(s) : []}
      reads={readsOf(s)}
      words={{
        title: t("ef.map.title"),
        probe: t("ef.map.probe"),
        sphere: (name, q) =>
          hiding ? t("ef.map.unmarked", { name }) : t("ef.map.sphere", { name, q: signed(q) }),
      }}
      label={t("ef.map.label", { what: inWords(s, hiding), reads: readsOf(s) })}
      onMove={useMove(ctx)}
    />
  );
}

// ---------- controls ----------
const number = (
  id: string,
  spec: NumberSpec,
  unit: string,
  unitName: string,
  get: (s: FieldState) => number,
  set: (s: FieldState, v: number) => FieldState,
  when?: (s: FieldState) => boolean,
): NumberControl<FieldState> => ({
  kind: "number",
  id,
  label: t(`ef.${id}` as MessageKey),
  unit,
  unitName,
  spec,
  // A place that a sphere pushed the probe to is between two steps.
  get: (s) => snap(get(s), spec),
  set: (s, v) => set(s, snap(v, spec)),
  ...(when && { when }),
});
const cm = [t("ef.unit.cmShort"), t("ef.unit.cm")] as const;
const LOOK: Control<FieldState> = {
  kind: "choice",
  id: "look",
  label: t("ef.look"),
  options: (["spheres", "plates"] as const).map((value) => ({
    value,
    label: t(`ef.look.${value}`),
  })),
  get: (s) => s.look,
  set: (s, look) =>
    look === s.look
      ? s
      : settled({
          ...s,
          look: look as Look,
          probe: (look === "plates" ? PLATES_INITIAL : INITIAL).probe,
        }),
};
const PROBE = [
  number(
    "px",
    PLACE,
    ...cm,
    (s) => s.probe.x,
    (s, x) => moved(s, "probe", x, s.probe.y),
  ),
  number(
    "py",
    PLACE,
    ...cm,
    (s) => s.probe.y,
    (s, y) => moved(s, "probe", s.probe.x, y),
  ),
];
const CONTROLS: Readonly<Record<Look, readonly Control<FieldState>[]>> = {
  spheres: [
    LOOK,
    number(
      "count",
      COUNT,
      t("ef.unit.spheres"),
      t("ef.unit.spheres"),
      (s) => s.count,
      (s, count) => settled({ ...s, count }),
    ),
    ...([0, 1, 2] as const).map((i) =>
      number(
        `q${i}`,
        CHARGE,
        "nC",
        t("ef.unit.nc"),
        (s) => s.balls[i].q,
        (s, q) => withCharge(s, i, q),
        i === 0 ? undefined : (s) => s.count > i,
      ),
    ),
    number("apart", APART, ...cm, apart, withApart, (s) => s.count > 1),
    ...PROBE,
  ],
  plates: [
    LOOK,
    number(
      "gap",
      GAP,
      ...cm,
      (s) => s.gap,
      (s, gap) => settled({ ...s, gap }),
    ),
    number(
      "volts",
      VOLTS,
      "V",
      t("ef.unit.volts"),
      (s) => s.volts,
      (s, volts) => ({ ...s, volts }),
    ),
    ...PROBE,
  ],
};

// ---------- graphs ----------
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v)!;
};
const rowKey = (s: FieldState) => `${fieldKey(s)} ${s.probe.y}`;
const row = (g: "e" | "v") => (s: FieldState) => alongRow(s).map((p) => [p.x, p[g]] as const);
const most = (s: FieldState, sign: 1 | -1) => Math.max(0, ...alongRow(s).map((p) => sign * p.v));
const GRAPHS: readonly [Graph<FieldState>, Graph<FieldState>] = [
  {
    id: "field",
    name: t("ef.graph.field"),
    title: t("ef.graph.field.title"),
    xLabel: t("ef.graph.x"),
    yLabel: t("ef.graph.field.y"),
    xMin: -EDGE,
    xMax: EDGE,
    yMax: (s) => topFor(Math.max(...alongRow(s).map((p) => p.e))),
    line: row("e"),
    point: (s) => [s.probe.x, size(probed(s)) / 1e3],
    curve: rowKey,
    caption: (s) => t(s.look === "plates" ? "ef.graph.field.plates" : "ef.graph.field.spheres"),
    label: (s) =>
      t("ef.graph.field.label", { x: s.probe.x.toFixed(1), e: strengthText(size(probed(s))) }),
  },
  {
    id: "volts",
    name: t("ef.graph.volts"),
    title: t("ef.graph.volts.title"),
    xLabel: t("ef.graph.x"),
    yLabel: t("ef.graph.volts.y"),
    xMin: -EDGE,
    xMax: EDGE,
    yMax: (s) => (most(s, 1) > 0 || most(s, -1) === 0 ? topFor(most(s, 1)) : 0),
    yMin: (s) => (most(s, -1) > 0 ? -topFor(most(s, -1)) : 0),
    line: row("v"),
    point: (s) => [s.probe.x, probed(s).v / 1e3],
    curve: rowKey,
    caption: () => t("ef.graph.volts.caption"),
    label: (s) => t("ef.graph.volts.label", { x: s.probe.x.toFixed(1), v: voltsText(probed(s).v) }),
  },
];

// ---------- something to find ----------
const same = (a: FieldState, b: FieldState) => fieldKey(a) === fieldKey(b);
/** The same sphere, seen from half as far, before this. */
const half = (s: FieldState, before: readonly FieldState[]) =>
  s.count === 1 && s.balls[0].q !== 0
    ? before.findLast(
        (b) =>
          b.look === "spheres" &&
          same(b, s) &&
          Math.abs(aloneAt(s, 0).r / aloneAt(b, 0).r - 2) < 0.06,
      )
    : undefined;
const elsewhere = (s: FieldState, before: readonly FieldState[]) =>
  between(s) && s.volts > 0
    ? before.findLast(
        (b) =>
          b.look === "plates" &&
          same(b, s) &&
          between(b) &&
          Math.hypot(b.probe.x - s.probe.x, b.probe.y - s.probe.y) >= 2 &&
          Math.abs(size(probed(b)) / size(probed(s)) - 1) < 0.02,
      )
    : undefined;
const wider = (s: FieldState, before: readonly FieldState[]) =>
  s.volts > 0 && between(s)
    ? before.findLast(
        (b) => b.look === "plates" && b.volts === s.volts && b.gap === 2 * s.gap && between(b),
      )
    : undefined;
const PROMPTS: Readonly<Record<Look, readonly TryThis<FieldState>[]>> = {
  spheres: [
    {
      id: "far",
      text: t("ef.try.far"),
      found: (s, before) => half(s, before) !== undefined,
      why: (s, before) =>
        t("ef.try.far.why", {
          from: strengthText(size(probed(half(s, before) ?? s))),
          to: strengthText(size(probed(s))),
        }),
    },
    {
      id: "nothing",
      text: t("ef.try.nothing"),
      found: (s) =>
        s.count > 1 &&
        standing(s).every((b) => b.q * s.balls[0].q > 0) &&
        size(probed(s)) < 0.02 * size(aloneAt(s, 0)),
      why: () => t("ef.try.nothing.why"),
    },
    {
      id: "zero",
      text: t("ef.try.zero"),
      found: (s) => s.count > 1 && Math.abs(probed(s).v) < 15 && size(probed(s)) > 1000,
      why: (s) => t("ef.try.zero.why", { e: strengthText(size(probed(s))) }),
    },
    {
      id: "pulled",
      text: t("ef.try.pulled"),
      found: (s) => s.count === 2 && s.balls[0].q * s.balls[1].q > 0 && pushOf(s).full < 0,
      why: (s) =>
        t("ef.try.pulled.why", {
          a: signed(s.balls[0].q),
          b: signed(s.balls[1].q),
          f: forceText(pushOf(s).full),
        }),
    },
  ],
  plates: [
    {
      id: "same",
      text: t("ef.try.same"),
      found: (s, before) => elsewhere(s, before) !== undefined,
      why: (s) => t("ef.try.same.why", { e: strengthText(size(probed(s))) }),
    },
    {
      id: "closer",
      text: t("ef.try.closer"),
      found: (s, before) => wider(s, before) !== undefined,
      why: (s, before) =>
        t("ef.try.closer.why", {
          from: strengthText(size(probed(wider(s, before) ?? s))),
          to: strengthText(size(probed(s))),
        }),
    },
    {
      id: "edge",
      text: t("ef.try.edge"),
      found: (s) => s.volts > 0 && !between(s) && size(probed(s)) < size(formulaAt(s)) * 0.4,
      why: (s) =>
        t("ef.try.edge.why", {
          e: strengthText(size(probed(s))),
          even: strengthText(size(formulaAt(s))),
        }),
    },
  ],
};

// ---------- the share link ----------
const place = (v: number) =>
  v
    .toFixed(2)
    .replace(/\.?0+$/, "")
    .replace(/^-0$/, "0");
const encode = (s: FieldState): Record<string, string> => ({
  look: s.look,
  p: `${place(s.probe.x)}_${place(s.probe.y)}`,
  ...(s.look === "plates"
    ? { d: String(s.gap), v: String(s.volts) }
    : Object.fromEntries(
        standing(s).map((b, i) => [NAMES[i]!.toLowerCase(), `${place(b.x)}_${place(b.y)}_${b.q}`]),
      )),
});
function decode(query: string, initial: FieldState): FieldState {
  const p = new URLSearchParams(query);
  const look = (["spheres", "plates"] as const).find((l) => l === p.get("look")) ?? initial.look;
  const start = look === initial.look ? initial : look === "plates" ? PLATES_INITIAL : INITIAL;
  const numbers = (key: string, n: number) => {
    const all = (p.get(key) ?? "")
      .split("_")
      .map((v) => (v.trim() === "" ? Number.NaN : Number(v)));
    return all.length === n && all.every(Number.isFinite) ? all : undefined;
  };
  const one = (key: string, spec: NumberSpec, or: number) => {
    const v = numbers(key, 1);
    return v ? snap(v[0]!, spec) : or;
  };
  const near = (v: number) => Math.min(EDGE, Math.max(-EDGE, v));
  const given = NAMES.map((n) => numbers(n.toLowerCase(), 3));
  // The spheres in the link, up to the first that is missing.
  const missing = given.findIndex((g) => !g);
  const count = missing < 0 ? 3 : missing;
  const balls = start.balls.map((b, i) => {
    const g = i < count ? given[i] : undefined;
    return g ? { x: near(g[0]!), y: near(g[1]!), q: snap(g[2]!, CHARGE) } : b;
  }) as unknown as FieldState["balls"];
  const at = numbers("p", 2);
  return settled({
    ...start,
    look,
    balls,
    count: count || start.count,
    probe: at ? { x: near(at[0]!), y: near(at[1]!) } : start.probe,
    gap: one("d", GAP, start.gap),
    volts: one("v", VOLTS, start.volts),
  });
}

function readingsFor(s: FieldState): readonly Reading[] {
  const now = probed(s);
  const formula = formulaAt(s);
  const shared: Reading[] = [
    { id: "field", label: t("ef.read.field"), value: strengthText(size(now)) },
    { id: "formula", label: t("ef.read.formula"), value: strengthText(size(formula)) },
    { id: "volts", label: t("ef.read.volts"), value: voltsText(now.v) },
    {
      id: "way",
      label: t("ef.read.way"),
      value:
        size(now) < 5
          ? t("ef.read.none")
          : `${(((Math.atan2(now.ey, now.ex) * 180) / Math.PI + 360) % 360).toFixed(0)}°`,
    },
    { id: "force", label: t("ef.read.force"), value: forceText(size(now) * 1e-9) },
  ];
  if (s.look === "plates")
    return [
      ...shared,
      {
        id: "is",
        label: t("ef.read.is"),
        value: t(between(s) ? "ef.is.between" : "ef.is.outside"),
        status: true,
      },
    ];
  const push = s.count === 2 ? pushOf(s) : undefined;
  return [
    ...shared,
    {
      id: "push",
      label: t("ef.read.push"),
      value: push ? forceText(push.full) : t("ef.read.none"),
    },
    {
      id: "coulomb",
      label: t("ef.read.coulomb"),
      value: push ? forceText(push.formula) : t("ef.read.none"),
    },
    { id: "is", label: t("ef.read.is"), value: t(`ef.is.${caseOf(s) ?? "none"}`), status: true },
  ];
}

function screenOf(look: Look): Simulation<FieldState> {
  return {
    id: "electric-field",
    name: t("ef.name"),
    subtitle: t("ef.on"),
    colour: "var(--pa-topic-electricity)",
    question: t(`ef.${look}.question`),
    lead: t(`ef.${look}.lead`),
    initial: look === "plates" ? PLATES_INITIAL : INITIAL,
    rate: 1,
    slowed: t("ef.time"),
    controls: CONTROLS[look],
    actions: [
      look === "spheres"
        ? {
            id: "swap",
            label: t("ef.swap"),
            set: (s) => [0, 1, 2].reduce((n, i) => withCharge(n, i, -s.balls[i as 0 | 1 | 2].q), s),
            said: () => t("ef.swap.said"),
            off: (s) => standing(s).every((b) => b.q === 0),
          }
        : {
            id: "middle",
            label: t("ef.middle"),
            set: (s) => moved(s, "probe", 0, 0),
            off: (s) => s.probe.x === 0 && s.probe.y === 0,
          },
    ],
    layers: [
      {
        id: "lines",
        label: t("ef.tool.lines"),
        on: true,
        tool: { icon: "waves", does: t("ef.tool.lines.does") },
      },
      {
        id: "volts",
        label: t("ef.tool.volts"),
        on: false,
        tool: { icon: "meter", does: t("ef.tool.volts.does") },
      },
      { id: "marks", label: t("ef.layer.marks"), on: true },
      { id: "parts", label: t("ef.layer.parts"), on: false },
      { id: "pushes", label: t("ef.layer.pushes"), on: false },
      { id: "labels", label: t("ef.layer.labels"), on: false },
    ],
    legend: [look, "probe", "supply"].map((group, i) => ({
      group,
      letter: "ABC"[i]!,
      label: t(`ef.part.${group}` as MessageKey),
    })),
    watch: (s) => {
      const [value] = strengthText(size(probed(s))).split(" ");
      return { value: value!, unit: t("ef.watch") };
    },
    ...(look === "spheres" && {
      cases: {
        label: t("ef.cases"),
        options: CASE_IDS.map((id) => ({
          id,
          label: t(`ef.case.${id}`),
          set: (s: FieldState) => settled({ ...s, ...CASES[id] }),
        })),
        now: caseOf,
      },
    }),
    happens: happensOf,
    puzzles: FIELD_PUZZLES,
    readings: readingsFor,
    graphs: GRAPHS,
    walk: FIELD_WALK,
    prompts: PROMPTS[look],
    why: t(`ef.${look}.why`),
    timeNote: t("ef.time"),
    hint: t(look === "spheres" ? "ef.hint" : "ef.hint.plates"),
    readout: readsOf,
    encode,
    decode,
    same: (a, b) => {
      const [x, y] = [encode(a), encode(b)];
      return Object.keys({ ...x, ...y }).every((k) => x[k] === y[k]);
    },
    figure: (ctx) => <Bench ctx={ctx} />,
    inside: (ctx) => <Map ctx={ctx} />,
  };
}
const FORMS = { spheres: screenOf("spheres"), plates: screenOf("plates") };
export const ELECTRIC_FIELD: Simulation<FieldState> = {
  ...FORMS.spheres,
  forms: { all: Object.values(FORMS), of: (s) => FORMS[s.look] },
};

/** The electric field round charged spheres, and between charged plates. */
export function ElectricField() {
  return <SimulationScreen sim={ELECTRIC_FIELD} />;
}
