"use client";

import {
  CircuitBench,
  CircuitDiagram,
  placeOf,
  type Gap,
  type Piece,
  type Post,
} from "@pa/apparatus/circuit-bench";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";
import { useEffect, useMemo, useRef } from "react";

import { snap } from "../_screen/logic";
import { SimulationScreen } from "../_screen/screen";
import type { FigureContext, Simulation } from "../_screen/types";
import { PartsBox } from "./box";
import { happensOf } from "./happens";
import {
  alter,
  ampsText,
  boardKey,
  changed,
  cellsLeft,
  clear,
  currentAt,
  flip,
  INITIAL,
  lampsLit,
  lay,
  meterOut,
  piecesOf,
  press,
  put,
  readBoard,
  remove,
  RESISTOR,
  sharedVolts,
  sharing,
  SHORT,
  shownOf,
  situationOf,
  START_IDS,
  startOf,
  switchOf,
  undo,
  VARIABLE,
  voltsText,
  wattsText,
  withOhms,
  writeBoard,
  type BenchState,
  type Meter,
} from "./model";
import { PickedPart } from "./picked";
import { CIRCUIT_PUZZLES } from "./puzzles";
import { CIRCUIT_WALK } from "./walk";

/** The state as it is now, for a press that comes before the screen has drawn the last one. */
function useLatest(ctx: FigureContext<BenchState>) {
  const latest = useRef(ctx.state);
  useEffect(() => {
    latest.current = ctx.state;
  }, [ctx.state]);
  return (change: (s: BenchState) => BenchState) => {
    const next = change(latest.current);
    if (next === latest.current) return next;
    latest.current = next;
    ctx.set(next);
    return next;
  };
}
/** The bench as it may be seen: a resistor found out has its marks back. */
const benchOf = ({ state, hiding }: FigureContext<BenchState>): BenchState =>
  state.secret && !hiding ? { ...state, secret: false } : state;
/** The drawings are drawn again only when something they show has changed. */
const usePieces = (ctx: FigureContext<BenchState>): readonly Piece[] => {
  const s = benchOf(ctx);
  const key = `${boardKey(s)} ${s.secret}`;
  // The key says all that the pieces depend on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => piecesOf(s), [key]);
};
const whereOf = (gap: Gap) => {
  const { across, column, row } = placeOf(gap);
  return t(across ? "cb.gap.across" : "cb.gap.down", { a: column + 1, b: row + 1 });
};
const wordsOf = (pieces: readonly Piece[]) => (gap: Gap) => {
  const p = pieces.find((x) => x.gap === gap);
  return p
    ? t("cb.gap.part", {
        part: t(`cb.part.${p.kind}` as MessageKey),
        where: whereOf(gap),
        i: ampsText(p.amps),
      })
    : t("cb.gap.empty", { where: whereOf(gap) });
};
const switched = (s: BenchState) => {
  const gap = switchOf(s);
  if (!gap) return "";
  const open = s.parts[gap]!.open;
  const flows = shownOf(s).main > 0;
  return t(
    open
      ? flows
        ? "cb.said.openStill"
        : "cb.said.open"
      : flows
        ? "cb.said.closed"
        : "cb.said.closedStill",
  );
};

/** What a press on a gap says. */
function saidOf(before: BenchState, after: BenchState, gap: Gap): string {
  const [was, is] = [before.parts[gap], after.parts[gap]];
  if (!is) {
    if (before.hold === "cell" && cellsLeft(before) === 0) return t("cb.said.noCells");
    return t("cb.said.first");
  }
  if (after.melted !== null) return t("cb.said.melted", { i: ampsText(after.melted) });
  if (!was) return t("cb.said.put", { part: t(`cb.part.${is.kind}` as MessageKey) });
  return is.kind === "switch" && was.open !== is.open ? switched(after) : "";
}

/** A small click as a part goes in or a switch closes. */
const CLICK = [
  { frequency: 1900, gain: 1, decay: 0.012 },
  { frequency: 3100, gain: 0.5, decay: 0.008 },
];
/** A dull snap as a fuse's wire goes. */
const SNAP = [
  { frequency: 240, gain: 1, decay: 0.05 },
  { frequency: 1300, gain: 0.6, decay: 0.02 },
];

function Bench({ ctx }: { ctx: FigureContext<BenchState> }) {
  const { state: s, say, sounds } = ctx;
  const change = useLatest(ctx);
  const pieces = usePieces(ctx);
  const words = useMemo(() => wordsOf(pieces), [pieces]);
  const board = writeBoard(s.parts);
  const heard = useRef(board);
  useEffect(() => {
    if (heard.current === board) return;
    // Turning a knob or choosing a value is silent; a part, a switch or a fuse is heard.
    const shape = (text: string) => text.replaceAll(/([rv])\d+/g, "$1");
    if (shape(heard.current) !== shape(board))
      sounds?.play(s.melted === null ? CLICK : SNAP, s.melted === null ? 0.12 : 0.35);
    heard.current = board;
  }, [board, s.melted, sounds]);
  return (
    <CircuitBench
      pieces={pieces}
      pick={s.pick}
      holding={s.hold !== null}
      probes={s.probes}
      volts={voltsText(shownOf(s).volts)}
      labels={Boolean(ctx.layers.labels)}
      group={ctx.pick}
      letters={ctx.letters}
      label={t("cb.figure.label")}
      words={words}
      onPress={(gap) => {
        let before = s;
        const after = change((now) => press((before = now), gap));
        say(saidOf(before, after, gap));
      }}
      onRemove={(gap) => {
        if (s.secret || !s.parts[gap]) return;
        change((now) => remove(now, gap));
        say(t("cb.said.out"));
      }}
    />
  );
}

function Diagram({ ctx }: { ctx: FigureContext<BenchState> }) {
  const { state: s, layers } = ctx;
  const change = useLatest(ctx);
  const pieces = usePieces(ctx);
  const { posts, volts } = shownOf(s);
  const shown: ReadonlyMap<Post, string> = new Map(
    layers.posts
      ? [...posts].map(([n, v]) => [n, `${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)} V`])
      : [],
  );
  const label = useMemo(
    () =>
      pieces.length
        ? t("cb.diagram.label", { parts: pieces.map((p) => wordsOf(pieces)(p.gap)).join("; ") })
        : t("cb.diagram.none"),
    [pieces],
  );
  return (
    <CircuitDiagram
      pieces={pieces}
      pick={s.pick}
      holding={s.hold !== null}
      probes={s.probes}
      volts={voltsText(volts)}
      posts={shown}
      charge={!layers.charge ? "none" : layers.electrons ? "electrons" : "current"}
      paused={ctx.paused}
      still={ctx.still}
      words={{
        title: t("cb.diagram.title"),
        coin: t("cb.holds.coin.short"),
        plastic: t("cb.holds.plastic.short"),
      }}
      label={label}
      onPress={(gap) => {
        let before = s;
        const after = change((now) => press((before = now), gap));
        ctx.say(saidOf(before, after, gap));
      }}
      onProbes={(probes) => change((now) => ({ ...now, probes }))}
    />
  );
}

function Box({ ctx }: { ctx: FigureContext<BenchState> }) {
  const change = useLatest(ctx);
  return (
    <PartsBox
      hold={ctx.state.hold}
      onHold={(hold) => change((s) => ({ ...s, hold }))}
      onDrop={(kind, gap) => {
        let before = ctx.state;
        const after = change((s) => {
          before = { ...s, hold: kind };
          // Dropped on a part that is there, it goes back in the box.
          return { ...put(s, kind, gap), hold: null };
        });
        ctx.say(before.parts[gap] ? "" : saidOf(before, after, gap));
      }}
    />
  );
}

const partOf = (s: BenchState) => (s.pick ? s.parts[s.pick] : undefined);
const liveOf = (s: BenchState) => (partOf(s) ? shownOf(s).each[s.pick!] : undefined);
/** The next of 1, 2, 5, 10… at or above a number: the top of an axis. */
const topFor = (v: number) => {
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= v * 0.999)!;
};
/** The six cells together. */
const MOST_VOLTS = 9;
const FULL = 5.5;

export const CIRCUIT_BENCH_SIM: Simulation<BenchState> = {
  id: "circuit-bench",
  name: t("cb.name"),
  subtitle: t("cb.on"),
  colour: "var(--pa-topic-electricity)",
  question: t("cb.question"),
  lead: t("cb.lead"),
  initial: INITIAL,
  rate: 1,
  slowed: t("cb.time.slowed"),
  controls: [
    {
      kind: "number",
      id: "ohms",
      label: t("cb.ohms"),
      unit: "Ω",
      unitName: t("cb.unit.ohms"),
      spec: RESISTOR,
      presets: { label: t("cb.ohms.presets"), values: [10, 47, 100, 470, 1000, 10_000] },
      note: (s) => t(sharing(s) === undefined ? "cb.ohms.note" : "cb.ohms.both"),
      when: (s) => partOf(s)?.kind === "resistor",
      get: (s) => (partOf(s)?.kind === "resistor" ? partOf(s)!.ohms : 100),
      set: (s, ohms) => (partOf(s)?.kind === "resistor" ? withOhms(s, snap(ohms, RESISTOR)) : s),
    },
    {
      kind: "number",
      id: "knob",
      label: t("cb.knob"),
      unit: "Ω",
      unitName: t("cb.unit.ohms"),
      spec: VARIABLE,
      when: (s) => partOf(s)?.kind === "variable",
      get: (s) => (partOf(s)?.kind === "variable" ? partOf(s)!.ohms : 100),
      set: (s, ohms) => (partOf(s)?.kind === "variable" ? withOhms(s, snap(ohms, VARIABLE)) : s),
    },
    {
      kind: "choice",
      id: "holds",
      label: t("cb.holds"),
      options: [
        { value: "coin", label: t("cb.holds.coin") },
        { value: "plastic", label: t("cb.holds.plastic") },
      ],
      when: (s) => partOf(s)?.kind === "test",
      get: (s) => partOf(s)?.holds ?? "coin",
      set: (s, holds) =>
        s.pick ? alter(s, s.pick, { holds: holds === "plastic" ? "plastic" : "coin" }) : s,
    },
    {
      kind: "choice",
      id: "meter",
      label: t("cb.meter"),
      options: [
        { value: "digital", label: t("cb.meter.digital") },
        { value: "needle", label: t("cb.meter.needle") },
      ],
      note: (s) => t(s.meter === "digital" ? "cb.meter.digital.note" : "cb.meter.needle.note"),
      when: (s) => s.probes !== null,
      get: (s) => s.meter,
      set: (s, meter) => ({ ...s, meter: meter as Meter }),
    },
  ],
  actions: [
    {
      id: "switch",
      label: (s) => {
        const gap = switchOf(s);
        return t(gap && s.parts[gap]!.open ? "cb.switch.close" : "cb.switch.open");
      },
      set: flip,
      said: switched,
      off: (s) => switchOf(s) === undefined,
    },
    {
      id: "voltmeter",
      label: t("cb.part.voltmeter"),
      set: meterOut,
      off: (s) => Object.keys(s.parts).length === 0 && !s.probes,
      tray: { does: t("cb.part.voltmeter.does"), on: (s) => s.probes !== null },
    },
    {
      id: "undo",
      label: t("cb.undo"),
      set: undo,
      off: (s) => s.past.length === 0,
      tray: { does: t("cb.undo.does") },
    },
    {
      id: "clear",
      label: t("cb.clear"),
      set: clear,
      said: () => t("cb.said.clear"),
      off: (s) => Object.keys(s.parts).length === 0,
      tray: { does: t("cb.clear.does") },
    },
  ],
  layers: [
    {
      id: "charge",
      label: t("cb.tool.charge"),
      on: true,
      tool: { icon: "waves", does: t("cb.tool.charge.does") },
    },
    {
      id: "posts",
      label: t("cb.tool.posts"),
      on: false,
      tool: { icon: "meter", does: t("cb.tool.posts.does") },
    },
    { id: "electrons", label: t("cb.layer.electrons"), on: false },
    { id: "labels", label: t("cb.layer.labels"), on: false },
  ],
  legend: (
    [
      "cell",
      "link",
      "lamp",
      "switch",
      "resistor",
      "variable",
      "ammeter",
      "fuse",
      "test",
      "voltmeter",
    ] as const
  ).map((group, i) => ({ group, letter: "ABCDEFGHIJ"[i]!, label: t(`cb.part.${group}`) })),
  watch: (s) => {
    const [value, unit] = ampsText(shownOf(s).main).split(" ") as [string, string];
    return { value, unit: t("cb.watch", { unit }) };
  },
  cases: {
    label: t("cb.starts"),
    options: START_IDS.map((id) => ({
      id,
      label: t(`cb.start.${id}` as MessageKey),
      set: (s) => lay(s, id),
      // These two would find what the visitor is asked to.
      ...(id === "parallel" ? { after: "two" } : id === "short" ? { after: "short" } : {}),
    })),
    now: startOf,
  },
  happens: happensOf,
  puzzles: CIRCUIT_PUZZLES,
  readings: (s) => {
    const { main, volts } = shownOf(s);
    const [part, live] = [partOf(s), liveOf(s)];
    const none = t("cb.read.none");
    const known = live !== undefined && live.amps !== 0;
    return [
      { id: "main", label: t("cb.read.main"), value: ampsText(main) },
      { id: "lit", label: t("cb.read.lit"), value: String(lampsLit(s).length) },
      { id: "meter", label: t("cb.read.meter"), value: s.probes ? voltsText(volts) : none },
      {
        id: "part",
        label: t("cb.read.part"),
        value: part ? t(`cb.part.${part.kind}` as MessageKey) : none,
      },
      { id: "amps", label: t("cb.read.amps"), value: live ? ampsText(live.amps) : none },
      {
        id: "volts",
        label: t("cb.read.volts"),
        value: live ? voltsText(Math.abs(live.volts)) : none,
      },
      {
        id: "ohms",
        label: t("cb.read.ohms"),
        value: known
          ? `${Math.abs(live.volts / live.amps)
              .toPrecision(3)
              .replace(/e\+4$/, " × 10⁴")} Ω`
          : none,
      },
      {
        id: "power",
        label: t("cb.read.power"),
        value: live ? wattsText(Math.abs(live.amps * live.volts)) : none,
      },
      {
        id: "is",
        label: t("cb.read.is"),
        value: t(`cb.state.${situationOf(s)}` as MessageKey),
        status: true,
      },
    ];
  },
  graphs: [
    {
      id: "current",
      name: t("cb.current.name"),
      title: t("cb.current.title"),
      xLabel: t("cb.current.x"),
      yLabel: t("cb.current.y"),
      xMax: MOST_VOLTS,
      yMax: (s) => topFor((currentAt(partOf(s), MOST_VOLTS) ?? 0.1) * 1e3),
      line: (s) =>
        currentAt(partOf(s), 1) === undefined
          ? []
          : Array.from({ length: 61 }, (_, i) => {
              // Close together near zero, where a lamp's line bends most.
              const v = MOST_VOLTS * (i / 60) ** 2;
              return [v, currentAt(partOf(s), v)! * 1e3] as const;
            }),
      point: (s) => {
        const live = liveOf(s);
        return live && currentAt(partOf(s), 1) !== undefined
          ? [Math.abs(live.volts), Math.abs(live.amps) * 1e3]
          : [Number.NaN, Number.NaN];
      },
      curve: (s) => {
        const part = partOf(s);
        return part ? `${part.kind} ${part.kind === "lamp" ? "" : part.ohms}` : "";
      },
      caption: (s) =>
        t(
          currentAt(partOf(s), 1) === undefined
            ? "cb.current.pick"
            : partOf(s)!.kind === "lamp"
              ? "cb.current.lamp"
              : "cb.current.straight",
        ),
      label: (s) => {
        const live = liveOf(s);
        return live
          ? t("cb.current.label", {
              v: Math.abs(live.volts).toFixed(2),
              i: ampsText(live.amps),
            })
          : t("cb.current.pick");
      },
    },
    {
      id: "share",
      name: t("cb.share.name"),
      title: t("cb.share.title"),
      when: (s) => sharing(s) !== undefined && s.probes?.join() === "22,32",
      xLabel: t("cb.share.x"),
      yLabel: t("cb.share.y"),
      xMax: 10,
      yMax: 4,
      line: (s) =>
        Array.from({ length: 41 }, (_, i) => {
          const kilo = Math.max(0.05, i / 4);
          return [kilo, sharedVolts(kilo * 1e3, s.meter)] as const;
        }),
      point: (s) => [(sharing(s) ?? Number.NaN) / 1e3, shownOf(s).volts],
      curve: (s) => s.meter,
      caption: () => t("cb.share.caption"),
      label: (s) =>
        t("cb.share.label", {
          r: ((sharing(s) ?? 0) / 1e3).toFixed(2),
          v: shownOf(s).volts.toFixed(2),
        }),
    },
  ],
  walk: CIRCUIT_WALK,
  prompts: [
    {
      id: "open",
      text: t("cb.try.open"),
      found: (s) => situationOf(s) === "switch",
      why: () => t("cb.try.open.why"),
    },
    {
      id: "two",
      text: t("cb.try.two"),
      found: (s) => {
        const lit = lampsLit(s);
        return lit.length > 1 && lit.every((l) => Math.abs(l.volts) > FULL);
      },
      why: (s) =>
        t("cb.try.two.why", {
          v: Math.abs(lampsLit(s)[0]!.volts).toFixed(1),
          i: ampsText(shownOf(s).main),
        }),
    },
    {
      id: "short",
      text: t("cb.try.short"),
      // Through wires, not through an ammeter that is in the wrong place.
      found: (s) => {
        const { main, each } = shownOf(s);
        return (
          main > SHORT &&
          !Object.entries(s.parts).some(
            ([g, p]) => p.kind === "ammeter" && Math.abs(each[g]!.amps) > SHORT,
          )
        );
      },
      why: (s) => t("cb.try.short.why", { i: ampsText(shownOf(s).main) }),
    },
    {
      id: "fuse",
      text: t("cb.try.fuse"),
      found: (s) => s.melted !== null,
      why: (s) => t("cb.try.fuse.why", { i: ampsText(s.melted ?? 0) }),
    },
    {
      id: "back",
      text: t("cb.try.back"),
      found: (s) => {
        const cells = Object.values(s.parts).filter((p) => p.kind === "cell");
        const { main } = shownOf(s);
        return (
          main > 0 &&
          main < SHORT &&
          cells.length > 2 &&
          Math.min(cells.filter((p) => p.turned).length, cells.filter((p) => !p.turned).length) ===
            1
        );
      },
      why: () => t("cb.try.back.why"),
    },
  ],
  why: t("cb.why"),
  timeNote: t("cb.time.slowed"),
  hint: (s) => {
    if (s.melted !== null) return t("cb.hint.melted", { i: ampsText(s.melted) });
    if (s.hold)
      return t("cb.hint.hold", { part: t(`cb.part.${s.hold}` as MessageKey).toLowerCase() });
    return t(`cb.hint.${situationOf(s)}` as MessageKey, { i: ampsText(shownOf(s).main) });
  },
  readout: (s) => {
    const live = liveOf(s);
    return live ? `${voltsText(Math.abs(live.volts))}, ${ampsText(live.amps)}` : "";
  },
  encode: (s) => ({
    on: writeBoard(s.parts),
    at: s.pick ?? "",
    vm: s.probes?.join("-") ?? "",
    kind: s.meter,
  }),
  decode: (query, initial) => {
    const p = new URLSearchParams(query);
    const text = p.get("on");
    const parts = text === null ? initial.parts : readBoard(text);
    // Text with no part in it at all is not a board; an empty one is.
    const real = !text || Object.keys(parts).length > 0;
    const pick = p.get("at");
    const post = /^([0-4][0-3])-([0-4][0-3])$/.exec(p.get("vm") ?? "");
    const board = real ? parts : initial.parts;
    const linked: BenchState = {
      ...initial,
      pick: pick === null ? initial.pick : board[pick] ? pick : null,
      probes: post && post[1] !== post[2] ? [post[1]!, post[2]!] : null,
      meter: p.get("kind") === "needle" ? "needle" : "digital",
    };
    // A fuse that would melt has done so by the time the page opens.
    return { ...changed(linked, board), past: [] };
  },
  same: (a, b) => boardKey(a) === boardKey(b),
  figure: (ctx) => <Bench ctx={ctx} />,
  inside: (ctx) => <Diagram ctx={ctx} />,
  build: {
    box: (ctx) => <Box ctx={ctx} />,
    picked: (ctx) => <PickedPart state={benchOf(ctx)} onChange={ctx.set} />,
    warns: (s) => s.melted !== null || shownOf(s).main > SHORT,
  },
};

/** The circuit bench: build any circuit, right or wrong, and see what it does. */
export function CircuitBenchScreen() {
  return <SimulationScreen sim={CIRCUIT_BENCH_SIM} />;
}
