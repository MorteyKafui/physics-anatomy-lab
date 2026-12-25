/**
 * The circuit bench's own logic: which part is in which gap, what a press does, and the numbers, all
 * from @pa/physics (AGENTS.md rule 1). Kept apart from React so it is tested on its own.
 */
import {
  GAPS,
  placeOf,
  type Gap,
  type PartKind,
  type Piece,
  type Post,
} from "@pa/apparatus/circuit-bench";
import {
  fusesThatMelt,
  lampAt,
  solveBoard,
  visibleLight,
  type BoardPart,
  type Lamp,
} from "@pa/physics";

import { snap } from "../_screen/logic";

export interface Part {
  readonly kind: PartKind;
  /** A cell the other way round. */
  readonly turned: boolean;
  /** An open switch. */
  readonly open: boolean;
  /** A melted fuse. */
  readonly blown: boolean;
  readonly holds: "coin" | "plastic";
  readonly ohms: number;
}
export type Parts = Readonly<Record<Gap, Part>>;
export type Meter = "digital" | "needle";

export interface BenchState {
  readonly parts: Parts;
  /** A part taken from the box, waiting for a gap. */
  readonly hold: PartKind | null;
  /** The part being looked at. */
  readonly pick: Gap | null;
  /** The posts that the voltmeter's red and black ends are on, while it is in use. */
  readonly probes: readonly [Post, Post] | null;
  readonly meter: Meter;
  /** What the last fuse to melt was carrying, A, until the circuit is changed again. */
  readonly melted: number | null;
  /** The resistor on the board is not marked: a puzzle's. */
  readonly secret: boolean;
  /** The boards before this one, for Undo, newest last. */
  readonly past: readonly string[];
}

/** The Lamps simulation's own lamp and fresh dry cell. */
export const LAMP: Lamp = { volts: 6, amps: 0.06, temperature: 2300 };
export const CELL = { emf: 1.5, inside: 0.25 } as const;
/**
 * What the small parts resist, Ω. A brass link and a coin are a few thousandths, a clean switch a
 * hundredth; a digital ammeter's shunt and a 0.5 A glass fuse some tenths.
 */
export const OHMS = { link: 0.005, coin: 0.005, switch: 0.01, ammeter: 0.2, fuse: 0.3 } as const;
/** What a fuse is marked, A. */
export const RATING = 0.5;
/** A digital voltmeter, and a school's with a needle: 1 mA at full scale of 10 V, so 10 kΩ. */
export const METERS: Readonly<Record<Meter, number>> = { digital: 10e6, needle: 10e3 };
export const MOST_CELLS = 6;
/** More than this from a battery is a short circuit, A: many times what any lamp here takes. */
export const SHORT = 1;

export const RESISTOR = {
  min: 1,
  max: 10_000,
  step: 1,
  decimals: 0,
  fine: 1,
  coarse: 100,
} as const;
export const VARIABLE = { min: 0, max: 200, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;
/** A knob turned right down still has its contact, Ω. */
const CONTACT = 0.1;

export const fresh = (kind: PartKind): Part => ({
  kind,
  turned: false,
  open: false,
  blown: false,
  holds: "coin",
  ohms: 100,
});

// ---------- the board as text: the share link, Undo, and whether two boards are the same ----------
const CODES: readonly (readonly [string, PartKind, Partial<Part>])[] = [
  ["c", "cell", {}],
  ["C", "cell", { turned: true }],
  ["l", "link", {}],
  ["b", "lamp", {}],
  ["s", "switch", {}],
  ["S", "switch", { open: true }],
  ["a", "ammeter", {}],
  ["f", "fuse", {}],
  ["F", "fuse", { blown: true }],
  ["t", "test", {}],
  ["p", "test", { holds: "plastic" }],
];
const codeOf = (p: Part) => {
  if (p.kind === "resistor") return `r${p.ohms}`;
  if (p.kind === "variable") return `v${p.ohms}`;
  return CODES.find(
    ([, kind, own]) =>
      kind === p.kind &&
      Object.entries({ turned: false, open: false, blown: false, holds: "coin", ...own }).every(
        ([k, v]) => p[k as keyof Part] === v,
      ),
  )![0];
};
export const writeBoard = (parts: Parts): string =>
  GAPS.flatMap((g) => (parts[g] ? [`${g}${codeOf(parts[g])}`] : [])).join("-");

/** A board from its text: whatever is not a part in a gap is left out. */
export function readBoard(text: string): Parts {
  const parts: Record<Gap, Part> = {};
  let cells = 0;
  for (const word of text.split("-")) {
    const [, gap, code, ohms] = /^([hv]\d\d)([a-zA-Z])(\d{1,5})?$/.exec(word) ?? [];
    if (!gap || !code || !GAPS.includes(gap)) continue;
    if (code === "r" || code === "v") {
      if (ohms === undefined) continue;
      const [kind, spec] =
        code === "r" ? (["resistor", RESISTOR] as const) : (["variable", VARIABLE] as const);
      parts[gap] = { ...fresh(kind), ohms: snap(Number(ohms), spec) };
      continue;
    }
    const found = CODES.find(([c]) => c === code);
    if (!found || ohms !== undefined) continue;
    if (found[1] === "cell" && ++cells > MOST_CELLS) continue;
    parts[gap] = { ...fresh(found[1]), ...found[2] };
  }
  return parts;
}

// ---------- the numbers ----------
export interface Live {
  /** From the part's first post to its second, A. */
  readonly amps: number;
  /** Across it, first post less second, V. */
  readonly volts: number;
  /** A lamp's light, as a share of its full light, and its filament, K. */
  readonly light: number;
  readonly temperature: number;
}
export interface Shown {
  readonly each: Readonly<Record<Gap, Live>>;
  /** The most that any cell gives, A. */
  readonly main: number;
  readonly cells: readonly Gap[];
  /** What the voltmeter reads, V. */
  readonly volts: number;
  /** Each joined post above the battery's minus, V. */
  readonly posts: ReadonlyMap<Post, number>;
}

const boardParts = (parts: Parts): BoardPart[] =>
  Object.entries(parts).map(([id, p]): BoardPart => {
    const { a, b } = placeOf(id);
    if (p.kind === "cell")
      return {
        kind: "cell",
        id,
        plus: p.turned ? b : a,
        minus: p.turned ? a : b,
        emf: CELL.emf,
        internalResistance: CELL.inside,
      };
    if (p.kind === "lamp") return { kind: "lamp", id, a, b, lamp: LAMP };
    if (p.kind === "fuse")
      return { kind: "fuse", id, a, b, ohms: OHMS.fuse, rating: RATING, blown: p.blown };
    const ohms =
      p.kind === "switch"
        ? p.open
          ? Infinity
          : OHMS.switch
        : p.kind === "test"
          ? p.holds === "coin"
            ? OHMS.coin
            : Infinity
          : p.kind === "resistor" || p.kind === "variable"
            ? Math.max(p.ohms, CONTACT)
            : OHMS[p.kind];
    return { kind: "resistor", id, a, b, ohms };
  });
const VOLTMETER = "voltmeter";
const withMeter = (list: BoardPart[], s: Pick<BenchState, "probes" | "meter">): BoardPart[] =>
  s.probes
    ? [
        ...list,
        {
          kind: "resistor",
          id: VOLTMETER,
          a: s.probes[0],
          b: s.probes[1],
          ohms: METERS[s.meter],
        },
      ]
    : list;

/** A current too small for any meter here is none: rounding, or a digital voltmeter's own. */
const NONE = 1e-9;
const known = new Map<string, Shown>();
const KNOWN = 200;

export const boardKey = (s: BenchState) =>
  `${writeBoard(s.parts)} ${s.probes?.join("") ?? ""} ${s.probes ? s.meter : ""}`;

/** The circuit's numbers, each board worked out once: a screen asks for the same one many times. */
export function shownOf(s: BenchState): Shown {
  const key = boardKey(s);
  const had = known.get(key);
  if (had) return had;
  const list = boardParts(s.parts);
  const solved = solveBoard(withMeter(list, s));
  const each: Record<Gap, Live> = {};
  const joined = new Set<Post>();
  const cells: Gap[] = [];
  for (const p of list) {
    const { a, b } = placeOf(p.id);
    joined.add(a).add(b);
    if (p.kind === "cell") cells.push(p.id);
    // A cell's current is given out of its plus; every other part's from its first post.
    const out = solved.current(p.id);
    const i = p.kind === "cell" ? (p.plus === a ? -out : out) : out;
    const temperature = p.kind === "lamp" ? solved.temperature(p.id) : 0;
    each[p.id] = {
      amps: Math.abs(i) < NONE ? 0 : i,
      volts: solved.pd(a, b),
      temperature,
      light: p.kind === "lamp" && i !== 0 ? visibleLight(temperature, LAMP.temperature) : 0,
    };
  }
  const last = list.findLast((p) => p.kind === "cell");
  const zero = last?.kind === "cell" ? last.minus : undefined;
  const shown: Shown = {
    each,
    cells,
    main: Math.max(0, ...cells.map((g) => Math.abs(each[g]!.amps))),
    volts:
      s.probes && joined.has(s.probes[0]) && joined.has(s.probes[1])
        ? solved.pd(s.probes[0], s.probes[1])
        : 0,
    posts: new Map(zero ? [...joined].map((n) => [n, solved.pd(n, zero)]) : []),
  };
  if (known.size >= KNOWN) known.delete(known.keys().next().value!);
  known.set(key, shown);
  return shown;
}

// ---------- numbers as they are read ----------
const significant = (v: number, n: number) =>
  v === 0 ? "0" : v.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))));
export { significant };
/** A current as a meter with three figures shows it: "60 mA", "5.8 A", "0.40 mA". */
export function ampsText(amps: number): string {
  const i = Math.abs(amps);
  if (i < 5e-7) return "0 mA";
  if (i >= 0.9995) return `${i.toFixed(1)} A`;
  const ma = i * 1e3;
  return `${ma < 1 ? significant(ma, 2) : ma < 10 ? ma.toFixed(1) : ma.toFixed(0)} mA`;
}
export const voltsText = (v: number) => `${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)} V`;
export const ohmsText = (o: number) => (o >= 1000 ? `${o / 1000} kΩ` : `${o} Ω`);
export const wattsText = (w: number) =>
  w < 1e-6 ? "0 W" : w < 0.01 ? `${significant(w * 1e3, 2)} mW` : `${significant(w, 2)} W`;

const showsOf = (s: BenchState, p: Part, live: Live): string => {
  switch (p.kind) {
    case "cell":
      return `${CELL.emf.toFixed(1)} V`;
    case "lamp":
      return voltsText(Math.abs(live.volts));
    case "resistor":
      return s.secret ? "?" : ohmsText(p.ohms);
    case "variable":
      return ohmsText(p.ohms);
    case "ammeter":
      return ampsText(live.amps);
    case "fuse":
      return `${RATING} A`;
    default:
      return "";
  }
};
/** The parts as the drawings take them. */
export function piecesOf(s: BenchState): Piece[] {
  const { each } = shownOf(s);
  return Object.entries(s.parts).map(([gap, p]) => {
    const live = each[gap]!;
    return {
      gap,
      kind: p.kind,
      turned: p.turned,
      open: p.open,
      blown: p.blown,
      holds: p.holds,
      ohms: p.kind === "resistor" && s.secret ? undefined : p.ohms,
      amps: live.amps,
      light: live.light,
      temperature: live.temperature,
      shows: showsOf(s, p, live),
    };
  });
}

// ---------- what the visitor does ----------
const UNDO = 40;
/** The board changed: any fuse that now carries too much melts, and the last board can be had back. */
export function changed(s: BenchState, parts: Parts, more: Partial<BenchState> = {}): BenchState {
  const next = { ...s, ...more, parts };
  const melts = fusesThatMelt(withMeter(boardParts(parts), next));
  const after = { ...parts };
  for (const { id } of melts) after[id] = { ...after[id]!, blown: true };
  return {
    ...next,
    parts: after,
    melted: melts[0]?.amps ?? null,
    past: [...s.past, writeBoard(s.parts)].slice(-UNDO),
  };
}
export const put = (s: BenchState, kind: PartKind, gap: Gap): BenchState =>
  s.parts[gap] || (kind === "cell" && cellsLeft(s) === 0)
    ? s
    : changed(
        s,
        { ...s.parts, [gap]: fresh(kind) },
        // Wires are put down one after another; anything else is one at a time.
        { pick: gap, hold: kind === "link" ? "link" : null },
      );
export const cellsLeft = (s: BenchState) =>
  MOST_CELLS - Object.values(s.parts).filter((p) => p.kind === "cell").length;
export function remove(s: BenchState, gap: Gap): BenchState {
  if (!s.parts[gap]) return s;
  const rest = Object.fromEntries(Object.entries(s.parts).filter(([g]) => g !== gap));
  return changed(s, rest, { pick: null });
}
export const alter = (s: BenchState, gap: Gap, to: Partial<Part>): BenchState =>
  s.parts[gap] ? changed(s, { ...s.parts, [gap]: { ...s.parts[gap], ...to } }) : s;

/** Looks at a part; the voltmeter goes across it. */
export const look = (s: BenchState, gap: Gap): BenchState => {
  const { a, b } = placeOf(gap);
  return { ...s, pick: gap, hold: null, probes: s.probes ? [a, b] : null };
};
/** A press on a gap: puts down what is held, works a switch, or looks at what is there. */
export function press(s: BenchState, gap: Gap): BenchState {
  const there = s.parts[gap];
  if (!there) return s.hold ? put(s, s.hold, gap) : s;
  if (there.kind === "switch" && !s.hold)
    return { ...alter(s, gap, { open: !there.open }), pick: gap };
  return look(s, gap);
}
export const undo = (s: BenchState): BenchState => {
  const last = s.past.at(-1);
  if (last === undefined) return s;
  const parts = readBoard(last);
  return {
    ...s,
    parts,
    hold: null,
    melted: null,
    pick: s.pick && parts[s.pick] ? s.pick : null,
    past: s.past.slice(0, -1),
  };
};
export const clear = (s: BenchState): BenchState => changed(s, {}, { pick: null, hold: null });

/** The switch the main button works: the one picked, or the first. */
export const switchOf = (s: BenchState): Gap | undefined =>
  s.pick && s.parts[s.pick]?.kind === "switch"
    ? s.pick
    : GAPS.find((g) => s.parts[g]?.kind === "switch");
export function flip(s: BenchState): BenchState {
  const gap = switchOf(s);
  return gap ? alter(s, gap, { open: !s.parts[gap]!.open }) : s;
}
/** The voltmeter comes out across the part being looked at, or is put away. */
export function meterOut(s: BenchState): BenchState {
  if (s.probes) return { ...s, probes: null };
  const gap = s.pick ?? Object.keys(s.parts)[0];
  if (!gap) return s;
  const { a, b } = placeOf(gap);
  return { ...s, probes: [a, b] };
}

// ---------- set-ups with a name ----------
const FOUR = "h00c-h10c-h20c-h30c-v00l-v01s-v40l-v41l";
const board = (own: string, pick: Gap, more: Partial<BenchState> = {}): BenchState => ({
  parts: readBoard(`${FOUR}-${own}`),
  hold: null,
  pick,
  probes: null,
  meter: "digital",
  melted: null,
  secret: false,
  past: [],
  ...more,
});
export const STARTS = {
  one: board("h02l-h12b-h22a-h32l", "h12"),
  series: board("h02b-h12b-h22a-h32l", "h02"),
  parallel: board("h02l-h12b-h22l-h32a-v12l-v22l-h13b", "h12"),
  share: board("h02r10000-h12l-h22r10000-h32l", "h22", { probes: ["22", "32"], meter: "needle" }),
  short: board("h02l-h12b-h22a-h32l-h01l-h11l-h21l-h31l", "h12"),
  wrong: board("h02l-h12b-h22l-h32l-v12l-h13a-v22l", "h13"),
} as const;
export type Start = keyof typeof STARTS;
export const START_IDS = Object.keys(STARTS) as Start[];
export const INITIAL: BenchState = STARTS.one;

/** Lays a named circuit out in place of what is there. Undo brings that back. */
export const lay = (s: BenchState, id: Start): BenchState => ({
  ...STARTS[id],
  past: [...s.past, writeBoard(s.parts)].slice(-UNDO),
});
const SHAPES = new Map(START_IDS.map((id) => [id, writeBoard(STARTS[id].parts)]));
export const startOf = (s: BenchState): Start | undefined => {
  if (sharing(s) !== undefined) return "share";
  const now = writeBoard(s.parts);
  return START_IDS.find((id) => SHAPES.get(id) === now);
};

/** Two equal resistors sharing the battery, laid out as "Sharing the volts": what each of them is, Ω. */
export function sharing(s: BenchState): number | undefined {
  const ohms = s.parts.h22?.kind === "resistor" ? s.parts.h22.ohms : undefined;
  if (ohms === undefined || s.parts.h02?.ohms !== ohms) return undefined;
  const shape = SHAPES.get("share")!.replaceAll("r10000", `r${ohms}`);
  return writeBoard(s.parts) === shape ? ohms : undefined;
}
/** A resistor's value. The two that share the volts are kept equal. */
export function withOhms(s: BenchState, ohms: number): BenchState {
  const p = s.pick ? s.parts[s.pick] : undefined;
  if (!s.pick || !p || (p.kind !== "resistor" && p.kind !== "variable")) return s;
  if (sharing(s) === undefined) return alter(s, s.pick, { ohms });
  return changed(s, {
    ...s.parts,
    h02: { ...s.parts.h02!, ohms },
    h22: { ...s.parts.h22!, ohms },
  });
}
/** What a voltmeter reads across one of two equal resistors, V. */
export const sharedVolts = (ohms: number, meter: Meter): number =>
  shownOf({
    ...STARTS.share,
    meter,
    parts: readBoard(
      writeBoard(STARTS.share.parts).replaceAll("r10000", `r${Math.max(1, Math.round(ohms))}`),
    ),
  }).volts;

/** A part's own current for the volts across it, A: undefined where that is not what it is about. */
export function currentAt(p: Part | undefined, volts: number): number | undefined {
  if (p?.kind === "lamp") return lampAt(LAMP, volts).current;
  if (p?.kind === "resistor" || p?.kind === "variable") return volts / Math.max(p.ohms, CONTACT);
  return undefined;
}

// ---------- what is going on ----------
export type Situation =
  "empty" | "noCell" | "short" | "flows" | "switch" | "plastic" | "blown" | "noLoop";
export function situationOf(s: BenchState): Situation {
  const parts = Object.values(s.parts);
  const { main, cells } = shownOf(s);
  if (parts.length === 0) return "empty";
  if (cells.length === 0) return "noCell";
  if (main > SHORT) return "short";
  if (main > NONE) return "flows";
  /** Would anything flow with these gaps closed? */
  const without = (mend: (p: Part) => Part | undefined) => {
    const next = Object.fromEntries(
      Object.entries(s.parts).map(([g, p]) => [g, mend(p) ?? p] as const),
    );
    return shownOf({ ...s, parts: next, probes: null }).main > NONE;
  };
  if (without((p) => (p.kind === "switch" ? { ...p, open: false } : undefined))) return "switch";
  if (without((p) => (p.kind === "test" ? { ...p, holds: "coin" } : undefined))) return "plastic";
  if (without((p) => (p.kind === "fuse" ? { ...p, blown: false } : undefined))) return "blown";
  return "noLoop";
}
export const lampsLit = (s: BenchState): readonly Live[] => {
  const { each } = shownOf(s);
  return Object.entries(s.parts).flatMap(([g, p]) =>
    p.kind === "lamp" && each[g]!.amps !== 0 ? [each[g]!] : [],
  );
};
