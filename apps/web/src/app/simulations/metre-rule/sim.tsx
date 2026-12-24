"use client";

import { RuleFigure, type RuleKind } from "@pa/apparatus/metre-rule";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/metre-rule";
import { useEffect, useMemo, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { Control, FigureContext, Simulation } from "../_screen/types";
import { happensOf } from "./happens";
import {
  balanceCurve,
  balanced,
  bluePoint,
  COLOURS,
  distanceOf,
  G,
  GRAMS,
  INITIAL,
  MARK,
  PIVOT,
  readingsOf,
  slid,
  swinging,
  type Colour,
  type RuleState,
} from "./model";
import { RULE_PUZZLES } from "./puzzles";
import { RULE_WALK } from "./walk";

const cm = (v: number) => v.toFixed(1);
/** What it does, in a sentence. */
const verdict = (s: RuleState) =>
  t(
    s.held
      ? "ru.is.held"
      : balanced(s)
        ? "ru.is.level"
        : readingsOf(s).net > 0
          ? "ru.is.right"
          : "ru.is.left",
  );

/** The bench, with what its button does. */
function Figure({ ctx }: { ctx: FigureContext<RuleState> }) {
  const { state, set, actions, say, layers } = ctx;
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const pushes = actions.push ?? 0;
  const pushedAt = useRef(pushes);
  useEffect(() => {
    if (pushedAt.current === pushes) return;
    pushedAt.current = pushes;
    const s = latest.current;
    say(t(s.held ? "ru.said.push-held" : balanced(s) ? "ru.said.back" : "ru.said.over"));
  }, [pushes, say]);

  // Lifted on to its props, or let go from them.
  const holds = actions.hold ?? 0;
  const heldAt = useRef(holds);
  useEffect(() => {
    if (heldAt.current === holds) return;
    heldAt.current = holds;
    const next = { ...latest.current, held: !latest.current.held };
    set(next);
    say(next.held ? t("ru.said.held") : t("ru.said.let-go", { is: verdict(next) }));
  }, [holds, set, say]);

  const r = useMemo(() => readingsOf(state), [state]);
  const advance = useMemo(() => swinging(state), [state]);
  const where = (colour: Colour) =>
    t("ru.figure.load", { cm: cm(state[colour].at), is: verdict(state) });
  return (
    <RuleFigure
      kind={state.kind}
      pivot={state.pivot}
      loads={[state.orange, state.blue, state.green]}
      weights={r.weights}
      moments={r.moments}
      own={r.own}
      held={state.held}
      unmarked={Boolean(state.unmarked)}
      centre={r.centre}
      rest={r.rest}
      advance={advance}
      pushes={pushes}
      paused={ctx.paused}
      still={ctx.still}
      layers={{
        distances: Boolean(layers.distances),
        moments: Boolean(layers.moments),
        weights: Boolean(layers.weights),
        labels: Boolean(layers.labels),
      }}
      pick={ctx.pick}
      letters={ctx.letters}
      label={t("ru.figure.label")}
      names={[
        t("ru.figure.stand"),
        t("ru.figure.orange"),
        t("ru.figure.blue"),
        t("ru.figure.green"),
      ]}
      words={[
        t("ru.figure.pivot", { cm: cm(state.pivot), is: verdict(state) }),
        where("orange"),
        where("blue"),
        where("green"),
      ]}
      limits={{ pivot: [PIVOT.min, PIVOT.max], load: [MARK.min, MARK.max] }}
      onPivot={(mark) => set({ ...latest.current, pivot: snap(mark, PIVOT) })}
      onLoad={(i, mark) => set(slid(latest.current, COLOURS[i], mark))}
    />
  );
}

const heavy = (colour: Colour): Control<RuleState> => ({
  kind: "number",
  id: `${colour}-mass`,
  label: t(`ru.${colour}.mass`),
  unit: t("ru.unit.g"),
  unitName: t("ru.unit.gName"),
  spec: GRAMS,
  get: (s) => s[colour].grams,
  set: (s, grams) => ({ ...s, [colour]: { ...s[colour], grams: snap(grams, GRAMS) } }),
});
const place = (colour: Colour): Control<RuleState> => ({
  kind: "number",
  id: `${colour}-at`,
  label: t(`ru.${colour}.at`),
  unit: t("ru.unit.cm"),
  unitName: t("ru.unit.cmName"),
  spec: MARK,
  note: (s) =>
    s[colour].grams ? t("ru.load.note", { cm: cm(distanceOf(s, s[colour])) }) : t("ru.load.none"),
  get: (s) => s[colour].at,
  set: (s, at) => slid(s, colour, at),
});

/** The two loads hang on either side of the knife edge. */
const apart = (s: RuleState) => (s.orange.at - s.pivot) * (s.blue.at - s.pivot) < 0;
/** How many times heavier the heavier load is; nothing when one is off. */
const ratio = (s: RuleState) => {
  if (s.green.grams) return 0;
  const [a, b] = [s.orange.grams, s.blue.grams];
  return a && b ? Math.max(a, b) / Math.min(a, b) : 0;
};
const lone = (s: RuleState) =>
  s.green.grams
    ? undefined
    : s.orange.grams && !s.blue.grams
      ? s.orange
      : s.blue.grams && !s.orange.grams
        ? s.blue
        : undefined;
/** The distances of the heavier load and the lighter one, for what was found. */
const arms = (s: RuleState) => {
  const [heavier, lighter] =
    s.orange.grams > s.blue.grams ? [s.orange, s.blue] : [s.blue, s.orange];
  return {
    m1: heavier.grams,
    d1: cm(distanceOf(s, heavier)),
    m2: lighter.grams,
    d2: cm(distanceOf(s, lighter)),
  };
};

export const METRE_RULE_SIM: Simulation<RuleState> = {
  id: "metre-rule",
  name: t("ru.name"),
  subtitle: t("ru.on"),
  colour: "var(--pa-topic-mechanics)",
  question: t("ru.question"),
  lead: t("ru.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("ru.time"),
  controls: [
    heavy("orange"),
    place("orange"),
    heavy("blue"),
    place("blue"),
    heavy("green"),
    place("green"),
    {
      kind: "number",
      id: "pivot",
      label: t("ru.pivot"),
      unit: t("ru.unit.cm"),
      unitName: t("ru.unit.cmName"),
      spec: PIVOT,
      get: (s) => s.pivot,
      set: (s, pivot) => ({ ...s, pivot: snap(pivot, PIVOT) }),
    },
    {
      kind: "choice",
      id: "rule",
      label: t("ru.kind"),
      options: [
        { value: "plain", label: t("ru.kind.plain") },
        { value: "weighted", label: t("ru.kind.weighted") },
      ],
      note: (s) => t(`ru.kind.${s.kind}.note`),
      get: (s) => s.kind,
      set: (s, kind) => ({ ...s, kind: kind as RuleKind }),
    },
  ],
  happens: happensOf,
  puzzles: RULE_PUZZLES,
  actions: [
    { id: "push", label: t("ru.push") },
    { id: "hold", label: t("ru.hold") },
  ],
  layers: [
    {
      id: "distances",
      label: t("ru.tool.distances"),
      on: true,
      tool: { icon: "ruler", does: t("ru.tool.distances.does") },
    },
    {
      id: "moments",
      label: t("ru.tool.moments"),
      on: false,
      tool: { icon: "meter", does: t("ru.tool.moments.does") },
    },
    { id: "weights", label: t("ru.layer.weights"), on: false },
    { id: "labels", label: t("ru.layer.labels"), on: false },
  ],
  legend: [
    { group: "rule", letter: "A", label: t("ru.part.rule") },
    { group: "stand", letter: "B", label: t("ru.part.stand") },
    { group: "orange", letter: "C", label: t("ru.part.orange") },
    { group: "blue", letter: "D", label: t("ru.part.blue") },
    { group: "green", letter: "E", label: t("ru.part.green") },
  ],
  watch: (s) =>
    s.held
      ? { value: "?", unit: t("ru.watch.held") }
      : {
          value: Math.abs(readingsOf(s).net).toFixed(1),
          unit: t(
            balanced(s)
              ? "ru.watch.level"
              : readingsOf(s).net > 0
                ? "ru.watch.right"
                : "ru.watch.left",
          ),
        },
  readings: (s) => {
    const r = readingsOf(s);
    const turns = (m: number) =>
      Math.abs(m) < 0.05
        ? t("ru.read.none")
        : t(m > 0 ? "ru.read.to-right" : "ru.read.to-left", { n: Math.abs(m).toFixed(1) });
    return [
      { id: "verdict", label: t("ru.read.verdict"), value: verdict(s), status: true },
      { id: "orange", label: t("ru.read.orange"), value: turns(r.moments[0]) },
      { id: "blue", label: t("ru.read.blue"), value: turns(r.moments[1]) },
      { id: "green", label: t("ru.read.green"), value: turns(r.moments[2]) },
      { id: "rule", label: t("ru.read.rule"), value: turns(r.own.moment) },
      { id: "left", label: t("ru.read.left"), value: `${r.left.toFixed(1)} N cm` },
      { id: "right", label: t("ru.read.right"), value: `${r.right.toFixed(1)} N cm` },
    ];
  },
  graphs: [
    {
      id: "balance",
      name: t("ru.balance.name"),
      title: t("ru.balance.title"),
      xLabel: t("ru.balance.x"),
      yLabel: t("ru.balance.y"),
      xMax: 210,
      yMax: 60,
      line: balanceCurve,
      goal: true,
      point: bluePoint,
      curve: (s) =>
        [s.kind, s.pivot, s.orange.grams, s.orange.at, s.green.grams, s.green.at].join(" "),
      caption: () => t("ru.balance.caption"),
      label: (s) => {
        const [x, y] = bluePoint(s);
        return t("ru.balance.label", { x, y: cm(y), is: verdict(s) });
      },
    },
    {
      id: "moments",
      name: t("ru.moments.name"),
      title: t("ru.moments.title"),
      xLabel: t("ru.moments.x"),
      yLabel: t("ru.moments.y"),
      xMax: 100,
      yMax: 100,
      line: () => [
        [0, 0],
        [100, 100],
      ],
      goal: true,
      point: (s) => {
        const r = readingsOf(s);
        return [r.left, r.right];
      },
      curve: () => "",
      caption: () => t("ru.moments.caption"),
      label: (s) => {
        const r = readingsOf(s);
        return t("ru.moments.label", { x: r.left.toFixed(1), y: r.right.toFixed(1) });
      },
    },
  ],
  walk: RULE_WALK,
  prompts: [
    {
      id: "half",
      text: t("ru.try.half"),
      found: (s) => balanced(s) && apart(s) && ratio(s) === 2,
      why: (s) => t("ru.try.half.why", arms(s)),
    },
    {
      id: "lever",
      text: t("ru.try.lever"),
      found: (s) => balanced(s) && apart(s) && ratio(s) >= 8,
      why: (s) => t("ru.try.lever.why", arms(s)),
    },
    {
      id: "centre",
      text: t("ru.try.centre"),
      found: (s) => balanced(s) && s.kind === "weighted" && COLOURS.every((c) => !s[c].grams),
      why: (s) => t("ru.try.centre.why", { cm: cm(s.pivot) }),
    },
    {
      id: "weigh",
      text: t("ru.try.weigh"),
      found: (s) => balanced(s) && lone(s) !== undefined,
      why: (s) => {
        const load = lone(s) ?? s.orange;
        const { centre, own } = readingsOf(s);
        return t("ru.try.weigh.why", {
          m: load.grams,
          d: cm(distanceOf(s, load)),
          c: cm(Math.abs(centre - s.pivot)),
          g: ((own.weight / G) * 1000).toFixed(0),
        });
      },
    },
    {
      id: "three",
      text: t("ru.try.three"),
      found: (s) => balanced(s) && COLOURS.every((c) => s[c].grams > 0),
      why: (s) => {
        const r = readingsOf(s);
        return t("ru.try.three.why", { left: r.left.toFixed(1), right: r.right.toFixed(1) });
      },
    },
  ],
  why: t("ru.why"),
  timeNote: t("ru.time"),
  hint: t("ru.figure.hint"),
  readout: (s) =>
    t(s.green.grams ? "ru.readout.three" : "ru.readout", {
      a: s.orange.grams,
      b: s.blue.grams,
      c: s.green.grams,
      p: cm(s.pivot),
    }),
  encode: (s): Record<string, string> => ({
    o: `${s.orange.grams}_${cm(s.orange.at)}`,
    b: `${s.blue.grams}_${cm(s.blue.at)}`,
    p: cm(s.pivot),
    rule: s.kind,
    ...(s.green.grams ? { g: `${s.green.grams}_${cm(s.green.at)}` } : {}),
    ...(s.held ? { h: "1" } : {}),
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const num = (
      raw: string | undefined,
      spec: typeof GRAMS | typeof MARK | typeof PIVOT,
      or: number,
    ) => {
      const v = raw ? Number(raw) : Number.NaN;
      return Number.isFinite(v) ? snap(v, spec) : or;
    };
    const load = (key: string, or: RuleState["orange"]) => {
      const [grams, at] = (p.get(key) ?? "").split("_");
      return { grams: num(grams, GRAMS, or.grams), at: num(at, MARK, or.at) };
    };
    const kind = p.get("rule");
    return {
      kind: kind === "plain" || kind === "weighted" ? kind : initial.kind,
      pivot: num(p.get("p") ?? undefined, PIVOT, initial.pivot),
      orange: load("o", initial.orange),
      blue: load("b", initial.blue),
      green: load("g", initial.green),
      held: p.get("h") === "1",
    };
  },
  same: (a, b) =>
    a.kind === b.kind &&
    a.pivot === b.pivot &&
    a.held === b.held &&
    COLOURS.every((c) => a[c].grams === b[c].grams && a[c].at === b[c].at),
  figure: (ctx) => <Figure ctx={ctx} />,
};

export function MetreRule() {
  return <SimulationScreen sim={METRE_RULE_SIM} />;
}
