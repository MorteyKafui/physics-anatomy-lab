/**
 * The A.C. circuit's numbers, all from @pa/physics (AGENTS.md rule 1). Kept apart from React so it is
 * tested on its own. The screen works in volts r.m.s., hertz, ohms, millihenries and microfarads.
 */
import { hasCan, hasCoil, type Parts } from "@pa/apparatus/ac-circuit";
import { acCircuit, acMoment, resonantFrequency, type AcCircuit } from "@pa/physics";

export type { Parts };
export interface AcState {
  readonly parts: Parts;
  /** V, r.m.s., as meters read. */
  readonly volts: number;
  readonly hertz: number;
  readonly ohms: number;
  /** mH. */
  readonly henries: number;
  /** µF. */
  readonly farads: number;
}
const spec = (min: number, max: number, step: number, coarse: number) =>
  ({ min, max, step, decimals: 0, fine: step, coarse }) as const;
export const HERTZ = spec(20, 500, 1, 20);
export const VOLTS = spec(1, 12, 1, 3);
export const OHMS = spec(5, 100, 5, 20);
export const HENRIES = spec(10, 200, 10, 50);
export const FARADS = spec(1, 50, 1, 5);
export const PARTS: readonly Parts[] = ["resistor", "coil", "capacitor", "all"];

export const INITIAL: AcState = {
  parts: "all",
  volts: 6,
  hertz: 100,
  ohms: 20,
  henries: 50,
  farads: 10,
};

/**
 * The resistance of the coil's own wire, Ω: 1.5 Ω for 10 mH. Coils of one size and one wire have more
 * of it for more turns, and their inductance goes as the turns squared.
 */
export const ownOhms = (henries: number) => 1.5 * Math.sqrt(henries / 10);
const circuitOf = (s: AcState, peak = 1): AcCircuit => ({
  volts: s.volts * peak,
  hertz: s.hertz,
  ohms: s.ohms,
  coil: hasCoil(s.parts) ? { henries: s.henries / 1000, ohms: ownOhms(s.henries) } : undefined,
  farads: hasCan(s.parts) ? s.farads * 1e-6 : undefined,
});
/** What the meters settle at: r.m.s. */
export const answerOf = (s: AcState) => acCircuit(circuitOf(s));
/** All the resistance there is, the coil's own with it. */
export const allOhms = (s: AcState) => s.ohms + (hasCoil(s.parts) ? ownOhms(s.henries) : 0);
/** Reactance, the coil's less the capacitor's, Ω. */
export const reactanceOf = (s: AcState) => {
  const a = answerOf(s);
  return a.coilReactance - a.capacitorReactance;
};
/** Where the coil and the capacitor cancel, Hz; NaN without both. */
export const tunedOf = (s: AcState) =>
  s.parts === "all" ? resonantFrequency(s.henries / 1000, s.farads * 1e-6) : Number.NaN;

/** So many ms in, with the supply rising through zero at 0: true volts and amperes, not r.m.s. */
export const momentOf = (s: AcState, ms: number) => acMoment(circuitOf(s, Math.SQRT2), ms / 1000);
export const cycle = (s: AcState) => 1000 / s.hertz;

/** The most current this circuit can have at any frequency on the dial, A. */
export function mostCurrent(s: AcState): number {
  const best = s.parts === "all" ? tunedOf(s) : s.parts === "capacitor" ? HERTZ.max : HERTZ.min;
  const hertz = Math.min(HERTZ.max, Math.max(HERTZ.min, best));
  return answerOf({ ...s, hertz }).current;
}
/** Frequencies for a graph's line, close together round its peak. */
export function sweep(s: AcState): number[] {
  const all = Array.from({ length: 97 }, (_, i) => HERTZ.min * (HERTZ.max / HERTZ.min) ** (i / 96));
  const f = tunedOf(s);
  if (f > HERTZ.min && f < HERTZ.max) {
    const wide = allOhms(s) / (2 * Math.PI * (s.henries / 1000));
    for (let k = -12; k <= 12; k += 1) all.push(f + (k / 12) * wide);
  }
  return all.filter((v) => v >= HERTZ.min && v <= HERTZ.max).sort((a, b) => a - b);
}

// ---------- the dial ----------
const ROUND = Math.log(HERTZ.max / HERTZ.min);
export const dialOf = (hertz: number) => Math.log(hertz / HERTZ.min) / ROUND;
export const hertzOf = (dial: number) => HERTZ.min * Math.exp(dial * ROUND);

// ---------- numbers as they are read ----------
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  return v.toFixed(Math.min(6, Math.max(0, places))).replace("-", "−");
}
export const milliamps = (i: number) => `${(i * 1e3).toFixed(0)} mA`;
export const volts = (v: number) =>
  `${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace("-", "−")} V`;
export const ohmsText = (r: number) => `${significant(r)} Ω`;
export type Step = "with" | "after" | "before";
const DEGREES = 180 / Math.PI;
export const lagOf = (s: AcState) => answerOf(s).phase * DEGREES;
/** Whether the current comes with the supply's p.d., after it or before it. */
export const stepOf = (s: AcState): Step => {
  const lag = Math.round(lagOf(s));
  return lag === 0 ? "with" : lag > 0 ? "after" : "before";
};
