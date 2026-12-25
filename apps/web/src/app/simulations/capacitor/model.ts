/**
 * The capacitor's numbers, all from @pa/physics (AGENTS.md rule 1): two plates and what they hold, and
 * a capacitor that charges and empties through a resistor. Kept apart from React so it is tested on its
 * own. The screen works in cm, mm, kΩ and µF; the physics in metres, ohms and farads.
 */
import type { Slab, Way } from "@pa/apparatus/capacitor";
import {
  chargingAt,
  discCapacitance,
  EPSILON_0,
  plateCapacitance,
  type Charging,
  type ChargingAt,
} from "@pa/physics";

export type Look = "plates" | "charging";
export interface CapState {
  readonly look: Look;
  /** Across each plate, cm; between them, mm. */
  readonly across: number;
  readonly gap: number;
  readonly slab: Slab;
  /** The supply, V. */
  readonly volts: number;
  /** The switch between the supply and the plates is closed. */
  readonly joined: boolean;
  /** What is on the plates once the switch has been opened, C. */
  readonly kept: number;
  /** The second bench: which way the two-way switch will be turned, V, kΩ and µF. */
  readonly way: Way;
  readonly emf: number;
  readonly ohms: number;
  readonly farads: number;
}

const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const ACROSS = spec(10, 24, 1, 0, 4);
export const GAP = spec(2, 50, 0.5, 1, 5);
export const VOLTS = spec(0, 500, 10, 0, 100);
export const EMF = spec(1, 12, 0.5, 1, 3);
export const OHMS = spec(1, 47, 1, 0, 10);
export const FARADS = spec(100, 1000, 10, 0, 100);

/** How many times more a slab lets the plates hold. Polythene, and ordinary soda-lime glass. */
export const RELATIVE: Readonly<Record<Slab, number>> = { air: 1, polythene: 2.3, glass: 7 };
export const SLABS = Object.keys(RELATIVE) as Slab[];

export const INITIAL: CapState = {
  look: "plates",
  across: 20,
  gap: 8,
  slab: "air",
  volts: 200,
  joined: true,
  kept: 0,
  way: "charge",
  emf: 9,
  ohms: 10,
  farads: 470,
};
export const CHARGING_INITIAL: CapState = { ...INITIAL, look: "charging" };

// ---------- the plates ----------
const radiusOf = (s: Pick<CapState, "across">) => s.across / 200;
export const areaOf = (s: Pick<CapState, "across">) => Math.PI * radiusOf(s) ** 2;

/**
 * What spills past the edges, as a share of ε₀ times the radius. It depends only on the gap over the
 * radius, and slowly, so it is worked out at a few places once and read between them for the lines.
 */
const NODES = 18;
const NEAR = Math.log(GAP.min / 1e3 / (ACROSS.max / 200));
const FAR = Math.log(GAP.max / 1e3 / (ACROSS.min / 200));
let spills: readonly number[] | undefined;
function spillAt(ratio: number): number {
  spills ??= Array.from({ length: NODES }, (_, i) => {
    const k = Math.exp(NEAR + ((FAR - NEAR) * i) / (NODES - 1));
    return (discCapacitance(1, k) - plateCapacitance(1, k)) / EPSILON_0;
  });
  const at = Math.min(
    NODES - 1.000001,
    Math.max(0, ((Math.log(ratio) - NEAR) / (FAR - NEAR)) * (NODES - 1)),
  );
  const i = Math.floor(at);
  return spills[i]! + (spills[i + 1]! - spills[i]!) * (at - i);
}
type Plates = Pick<CapState, "across" | "gap" | "slab">;
/** What the plates hold for each volt, edges and all, F. */
export function capacitanceOf(s: Plates): number {
  const [r, d] = [radiusOf(s), s.gap / 1e3];
  return plateCapacitance(r, d, RELATIVE[s.slab]) + EPSILON_0 * r * spillAt(d / r);
}
/** And by C = εᵣε₀A ÷ d. */
export const formulaOf = (s: Plates) =>
  plateCapacitance(radiusOf(s), s.gap / 1e3, RELATIVE[s.slab]);

export interface PlatesNow {
  readonly farads: number;
  readonly charge: number;
  readonly volts: number;
  /** J, and V/m midway between them. */
  readonly energy: number;
  readonly field: number;
}
export function platesOf(s: CapState): PlatesNow {
  const farads = capacitanceOf(s);
  const charge = s.joined ? farads * s.volts : s.kept;
  const volts = s.joined ? s.volts : charge / farads;
  return {
    farads,
    charge,
    volts,
    energy: 0.5 * charge * volts,
    field: volts / (s.gap / 1e3),
  };
}
/** The switch opened, which leaves the charge where it is, or closed again on the supply. */
export const switched = (s: CapState): CapState =>
  s.joined ? { ...s, joined: false, kept: platesOf(s).charge } : { ...s, joined: true, kept: 0 };

/** Pairs of marks drawn on the plates: one for each 1.3 nC, up to as many as there is room for. */
export const MOST_MARKS = 26;
export const marksOf = (s: CapState) =>
  Math.min(MOST_MARKS, Math.round(platesOf(s).charge / 1.3e-9));

// ---------- charging ----------
export const circuitOf = (s: CapState): Charging => ({
  emf: s.way === "charge" ? s.emf : 0,
  ohms: s.ohms * 1e3,
  farads: s.farads * 1e-6,
  from: s.way === "charge" ? 0 : s.emf,
});
/** The time constant, s. */
export const tauOf = (s: CapState) => (s.ohms * s.farads) / 1e3;
/** By then it is 99% done. */
export const DONE = 5;
export const momentOf = (s: CapState, t: number): ChargingAt => chargingAt(circuitOf(s), t);
/** What each part has had by a moment, mJ: kept in the capacitor, and turned to heat. */
export function energyAt(s: CapState, t: number) {
  const now = momentOf(s, t);
  const start = momentOf(s, 0);
  const given = s.way === "charge" ? s.emf * now.charge : start.energy;
  return { kept: now.energy * 1e3, heat: (given - now.energy) * 1e3 };
}

// ---------- numbers as they are read ----------
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  return v.toFixed(Math.min(6, Math.max(0, places))).replace("-", "−");
}
export const pf = (f: number) => `${significant(f * 1e12)} pF`;
export const nc = (q: number) => `${significant(q * 1e9)} nC`;
export const voltsText = (v: number) => `${v < 0.5 ? "0" : v.toFixed(0)} V`;
export const small = (v: number) => `${v.toFixed(2)} V`;
export const microamps = (a: number) =>
  `${Math.abs(a) < 5e-8 ? "0" : significant(Math.abs(a) * 1e6)} µA`;
