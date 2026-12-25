/**
 * A capacitor of two round metal plates, and one that charges and discharges through a resistor.
 *
 * Two plates. The simple formula C = εᵣε₀A/d takes the field to be even between the plates and nothing
 * outside. It spills past the edges, so the plates hold more. For two thin discs facing each other the
 * exact answer comes from Love's integral equation (E. R. Love, 1949): with κ = d/a,
 *
 *   f(x) = 1 + (κ/π) ∫₋₁¹ f(y) dy / (κ² + (x − y)²),   C = 2ε₀a ∫₋₁¹ f(x) dx
 *
 * A slab between the plates is taken to fill the space straight between them and none of what spills
 * out, so it multiplies the first part of the capacitance and leaves the rest.
 *
 * Charging. With a resistor R, V = E(1 − e^(−t/RC)) from empty, and V = V₀e^(−t/RC) when it empties.
 *
 * Metres, farads, volts, ohms, seconds. Cross-checked against validation/pa_validation/capacitor.py.
 */
import { EPSILON_0 } from "./electrostatics";

/** C = εᵣε₀A ÷ d for round plates. */
export const plateCapacitance = (radius: number, gap: number, relative = 1) =>
  (relative * EPSILON_0 * Math.PI * radius ** 2) / gap;

/** Gauss–Legendre points and weights on 0 to 1, by Newton's method on the polynomial. */
function gauss(n: number): { readonly x: Float64Array; readonly w: Float64Array } {
  const [x, w] = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i += 1) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let k = 0; k < 100; k += 1) {
      let [p, before] = [1, 0];
      for (let j = 1; j <= n; j += 1)
        [p, before] = [((2 * j - 1) * z * p - (j - 1) * before) / j, p];
      slope = (n * (z * p - before)) / (z * z - 1);
      const step = p / slope;
      z -= step;
      if (Math.abs(step) < 1e-15) break;
    }
    x[i] = (1 - z) / 2;
    w[i] = 1 / ((1 - z * z) * slope * slope);
  }
  return { x, w };
}
/** Points along half a disc: enough for plates a hundredth of their radius apart. */
const POINTS = 72;
const { x: X, w: W } = gauss(POINTS);

/** ∫₋₁¹ f for Love's equation. f is even, so half of it is solved. */
function loveIntegral(k: number): number {
  const kernel = (x: number, y: number) => 1 / (k * k + (x - y) ** 2) + 1 / (k * k + (x + y) ** 2);
  const rows: Float64Array[] = [];
  for (let i = 0; i < POINTS; i += 1) {
    const row = new Float64Array(POINTS + 1);
    const x = X[i]!;
    let sum = 0;
    for (let j = 0; j < POINTS; j += 1) {
      const a = (k / Math.PI) * W[j]! * kernel(x, X[j]!);
      row[j] = -a;
      sum += a;
    }
    // Close plates make a kernel sharper than the points can see. Its own area is known exactly, so
    // only what f changes by is left to them.
    const whole = (Math.atan((1 - x) / k) + Math.atan((1 + x) / k)) / Math.PI;
    row[i]! += 1 - whole + sum;
    row[POINTS] = 1;
    rows.push(row);
  }
  for (let c = 0; c < POINTS; c += 1) {
    let p = c;
    for (let r = c + 1; r < POINTS; r += 1)
      if (Math.abs(rows[r]![c]!) > Math.abs(rows[p]![c]!)) p = r;
    [rows[c], rows[p]] = [rows[p]!, rows[c]!];
    const top = rows[c]!;
    for (let r = c + 1; r < POINTS; r += 1) {
      const row = rows[r]!;
      const f = row[c]! / top[c]!;
      for (let j = c; j <= POINTS; j += 1) row[j]! -= f * top[j]!;
    }
  }
  const f = new Float64Array(POINTS);
  for (let c = POINTS - 1; c >= 0; c -= 1) {
    let s = rows[c]![POINTS]!;
    for (let j = c + 1; j < POINTS; j += 1) s -= rows[c]![j]! * f[j]!;
    f[c] = s / rows[c]![c]!;
  }
  return 2 * f.reduce((sum, v, i) => sum + v * W[i]!, 0);
}

/** Two thin round plates facing each other, edges and all; `relative` for a slab that fills the gap. */
export function discCapacitance(radius: number, gap: number, relative = 1): number {
  if (!(radius > 0) || !(gap > 0)) throw new RangeError("plates have a size and a gap");
  const air = 2 * EPSILON_0 * radius * loveIntegral(gap / radius);
  return air + plateCapacitance(radius, gap, relative - 1);
}

export interface Charging {
  /** The battery's volts while it charges; 0 while it empties through the resistor. */
  readonly emf: number;
  readonly ohms: number;
  readonly farads: number;
  /** Across the capacitor as it starts, V. */
  readonly from: number;
}
export interface ChargingAt {
  /** Across the capacitor, V. */
  readonly volts: number;
  /** Into its plus plate, A: negative as it empties. */
  readonly current: number;
  readonly charge: number;
  readonly energy: number;
}
export const timeConstant = (c: Pick<Charging, "ohms" | "farads">) => c.ohms * c.farads;

export function chargingAt(c: Charging, t: number): ChargingAt {
  if (!(t >= 0)) throw new RangeError(`time from the switch is 0 or more, got ${t}`);
  const left = (c.from - c.emf) * Math.exp(-t / timeConstant(c));
  const volts = c.emf + left;
  return {
    volts,
    current: left === 0 ? 0 : -left / c.ohms,
    charge: c.farads * volts,
    energy: 0.5 * c.farads * volts * volts,
  };
}
