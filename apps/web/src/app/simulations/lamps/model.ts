/**
 * The lamps' numbers, all from @pa/physics (AGENTS.md rule 1): the circuit the visitor makes, and
 * what it gives. Kept apart from React so it is tested on its own.
 */
import { LAMPS_BENCH } from "@pa/apparatus/lamps";
import { lampAt, lampReadings, visibleLight, type Lamp, type LampReadings } from "@pa/physics";

export interface LampsState {
  /** How many 1.5 V cells, one after another. */
  readonly cells: number;
  readonly lamps: number;
  readonly parallel: boolean;
  /** Lamps unscrewed, from 0, in order. */
  readonly out: readonly number[];
}

/** The small lamp of a school kit, by its label; a vacuum filament this small runs near 2300 K. */
export const LAMP: Lamp = { volts: 6, amps: 0.06, temperature: 2300 };
/** A fresh alkaline cell. */
export const CELL = { emf: 1.5, internalResistance: 0.25 } as const;

const count = (max: number) => ({ min: 1, max, step: 1, decimals: 0, fine: 1, coarse: 1 }) as const;
export const CELLS = count(LAMPS_BENCH.cells);
export const LAMPS = count(LAMPS_BENCH.lamps);

/** It opens on one bright lamp, with everything about joining more still to find. */
export const INITIAL: LampsState = { cells: 4, lamps: 1, parallel: false, out: [] };

export interface Shown extends LampReadings {
  /** Each lamp's light, as a share of what it gives at its label's volts. */
  readonly light: readonly number[];
}

const known = new Map<string, Shown>();
/** The circuit's readings, each worked out once: the same few circuits are asked for again. */
export function readingsOf(s: LampsState): Shown {
  const key = `${s.cells} ${s.lamps} ${s.parallel} ${s.out.join()}`;
  let r = known.get(key);
  if (!r) {
    const circuit = lampReadings({ lamp: LAMP, ...CELL, ...s });
    const light = circuit.each.map((e) =>
      e.current > 0 ? visibleLight(e.temperature, LAMP.temperature) : 0,
    );
    known.set(key, (r = { ...circuit, light }));
  }
  return r;
}

/** The first lamp that is in its holder, or none. */
export const firstIn = (s: LampsState): number | undefined => {
  const i = Array.from({ length: s.lamps }, (_, n) => n).find((n) => !s.out.includes(n));
  return i;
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
  out: s.out.filter((n) => n < lamps),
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
    readingsOf({ ...s, lamps: i + 1, out: [] }).main * 1e3,
  ]);
