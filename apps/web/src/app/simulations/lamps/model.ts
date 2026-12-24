/**
 * The lamps' numbers, all from @pa/physics (AGENTS.md rule 1): the circuit the visitor makes, and
 * what it gives. Kept apart from React so it is tested on its own.
 */
import { LAMPS_BENCH } from "@pa/apparatus/lamps";
import {
  lampAt,
  lampReadings,
  visibleLight,
  type Lamp,
  type LampJoin,
  type LampReadings,
} from "@pa/physics";

export interface LampsState {
  /** How many 1.5 V cells, one after another. */
  readonly cells: number;
  readonly lamps: number;
  readonly join: LampJoin;
  /** Lamps unscrewed, from 0, in order. */
  readonly out: readonly number[];
  /** The switch next to the battery is open. */
  readonly open: boolean;
  /** Each cell's internal resistance, Ω. */
  readonly inside: number;
  /** What the voltmeter is clipped across: lamp 1, or the battery. */
  readonly probe: "lamp" | "battery";
}

/** The small lamp of a school kit, by its label; a vacuum filament this small runs near 2300 K. */
export const LAMP: Lamp = { volts: 6, amps: 0.06, temperature: 2300 };
/** A dry cell: its emf stays near this while it wears, and its internal resistance climbs. */
export const CELL = { emf: 1.5, fresh: 0.25 } as const;
/** The ways of joining, and the ones that are of three lamps. */
export const JOINS = ["series", "parallel", "then", "beside"] as const;
const mixed = (join: LampJoin) => join === "then" || join === "beside";

const count = (max: number) => ({ min: 1, max, step: 1, decimals: 0, fine: 1, coarse: 1 }) as const;
export const CELLS = count(LAMPS_BENCH.cells);
export const LAMPS = count(LAMPS_BENCH.lamps);

/** From a fresh cell's to a worn one's: no real cell has none. */
export const INSIDE = {
  min: CELL.fresh,
  max: 5,
  step: 0.25,
  decimals: 2,
  fine: 0.25,
  coarse: 1,
} as const;

/** It opens on one bright lamp, with everything about joining more still to find. */
export const INITIAL: LampsState = {
  cells: 4,
  lamps: 1,
  join: "series",
  out: [],
  open: false,
  inside: CELL.fresh,
  probe: "lamp",
};

export interface Shown extends LampReadings {
  /** Each lamp's light, as a share of what it gives at its label's volts. */
  readonly light: readonly number[];
}

const known = new Map<string, Shown>();
/** The circuit's readings, each worked out once: the same few circuits are asked for again. */
export function readingsOf(s: LampsState): Shown {
  const key = `${s.cells} ${s.lamps} ${s.join} ${s.out.join()} ${s.open} ${s.inside}`;
  let r = known.get(key);
  if (!r) {
    const circuit = lampReadings({
      lamp: LAMP,
      emf: CELL.emf,
      internalResistance: s.inside,
      cells: s.cells,
      lamps: s.lamps,
      join: s.join,
      open: s.open,
      out: s.out,
    });
    const light = circuit.each.map((e) =>
      e.current > 0 ? visibleLight(e.temperature, LAMP.temperature) : 0,
    );
    known.set(key, (r = { ...circuit, light }));
  }
  return r;
}

/** The first lamp that is lit; else the first that is in its holder, or none. */
export const firstIn = (s: LampsState): number | undefined => {
  const lit = readingsOf(s).each.findIndex((e) => e.current > 0);
  if (lit >= 0) return lit;
  return Array.from({ length: s.lamps }, (_, n) => n).find((n) => !s.out.includes(n));
};
/** That lamp's light, as a share of its full light. */
export const lightOf = (s: LampsState): number => {
  const i = firstIn(s);
  return i === undefined ? 0 : readingsOf(s).light[i]!;
};

/** Unscrews a lamp, or puts it back. */
export const toggle = (s: LampsState, i: number): LampsState => ({
  ...s,
  out: s.out.includes(i) ? s.out.filter((n) => n !== i) : [...s.out, i].sort((a, b) => a - b),
});
/** A lamp that is taken away is not left unscrewed for when it comes back. */
export const withLamps = (s: LampsState, lamps: number): LampsState => ({
  ...s,
  lamps,
  // With one taken from a mixed three, the two left are one loop.
  join: lamps < 3 && mixed(s.join) ? "series" : s.join,
  out: s.out.filter((n) => n < lamps),
});

/** Joined another way. The mixed ways are of three lamps, so they bring the third. */
export const joined = (s: LampsState, join: LampJoin): LampsState => ({
  ...s,
  join,
  lamps: mixed(join) ? 3 : s.lamps,
});

/** One lamp's current against its volts, V against mA. */
export const currentCurve = (): [number, number][] =>
  Array.from({ length: 81 }, (_, i) => {
    // Close together near zero, where it bends most.
    const v = 6.5 * (i / 80) ** 2;
    return [v, lampAt(LAMP, v).current * 1e3];
  });
/** One lamp's V ⁄ I against its volts, V against Ω. */
export const resistanceCurve = (): [number, number][] =>
  currentCurve().map(([v]) => [v, lampAt(LAMP, v).resistance]);
/** The battery's current as lamps are added, joined as they are now, against mA. */
export const batteryCurve = (s: LampsState): [number, number][] =>
  Array.from({ length: LAMPS.max }, (_, i) => [
    i + 1,
    readingsOf({ ...withLamps(s, i + 1), out: [] }).main * 1e3,
  ]);
