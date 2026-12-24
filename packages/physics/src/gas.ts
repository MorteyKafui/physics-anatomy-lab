/**
 * Air in a syringe. SI units: Pa, m³, K, mol, s.
 *
 * At rest it is an ideal gas, p V = n R T. Squeezed in a time that is not long, it warms, because the
 * plunger does work on it, and loses that heat by conduction to the barrel, which is held at one
 * temperature. The warming is averaged over the barrel's round section: conduction in a cylinder
 * splits into modes, each dying away at its own rate λₖ = α jₖ² ⁄ a², with jₖ the zeros of the Bessel
 * function J₀ and 4 ⁄ jₖ² its share of the average. So a very quick squeeze is adiabatic and a very
 * slow one isothermal. Mixing by the moving gas, and heat lost through the ends, are left out.
 *
 * Cross-checked against validation/pa_validation/gas.py, which solves the gas shell by shell.
 */

import { AIR_MOLAR_MASS, GAS_CONSTANT } from "./helmholtz";

/** Molecules in a mole, exact. */
export const AVOGADRO = 6.02214076e23;
/** Dry air: its heat capacity ratio, and how well it conducts heat near 300 K, W ⁄ (m K). */
const AIR = { gamma: 1.4, conductivity: 0.026 } as const;

const positive = (value: number, name: string) => {
  if (!(value > 0) || !Number.isFinite(value))
    throw new RangeError(`${name} must be a positive number, got ${value}`);
  return value;
};

/** p = n R T ⁄ V. */
export const gasPressure = (moles: number, kelvin: number, volume: number) =>
  (positive(moles, "moles") * GAS_CONSTANT * positive(kelvin, "kelvin")) /
  positive(volume, "volume");

/** V = n R T ⁄ p: how much room a gas takes at a pressure. */
export const gasVolume = (moles: number, kelvin: number, pressure: number) =>
  (positive(moles, "moles") * GAS_CONSTANT * positive(kelvin, "kelvin")) /
  positive(pressure, "pressure");

/** n = p V ⁄ (R T). */
export const gasAmount = (pressure: number, volume: number, kelvin: number) =>
  (positive(pressure, "pressure") * positive(volume, "volume")) /
  (GAS_CONSTANT * positive(kelvin, "kelvin"));

/** The molecules' average speed, √(8 R T ⁄ (π M)). */
export const averageSpeed = (kelvin: number, molarMass: number = AIR_MOLAR_MASS) =>
  Math.sqrt((8 * GAS_CONSTANT * positive(kelvin, "kelvin")) / (Math.PI * molarMass));

/**
 * How the molecules' speeds are shared out (Maxwell and Boltzmann): the share of them, for each m/s,
 * near a speed v.
 */
export function speedShare(kelvin: number, v: number, molarMass: number = AIR_MOLAR_MASS): number {
  const a2 = (GAS_CONSTANT * positive(kelvin, "kelvin")) / molarMass;
  return Math.sqrt(2 / Math.PI) * (v ** 2 / a2 ** 1.5) * Math.exp(-(v ** 2) / (2 * a2));
}

/**
 * Van der Waals' gas, whose molecules take up room and pull on each other: for air, a = 0.1358
 * Pa m⁶ ⁄ mol² and b = 3.64 × 10⁻⁵ m³ ⁄ mol.
 */
export function vanDerWaalsPressure(moles: number, kelvin: number, volume: number): number {
  const [a, b] = [0.1358, 3.64e-5];
  const each = positive(volume, "volume") / positive(moles, "moles");
  if (each <= b) throw new RangeError("the molecules do not fit in that volume");
  return (GAS_CONSTANT * positive(kelvin, "kelvin")) / (each - b) - a / each ** 2;
}

/** The first zeros of J₀. */
const ZEROS = [
  2.404825557695773, 5.520078110286311, 8.653727912911013, 11.79153443901428, 14.93091770848779,
  18.07106396791092, 21.21163662987926, 24.3524715307493,
];

export interface Squeeze {
  readonly moles: number;
  /** The barrel's temperature, which is the gas's at the start. */
  readonly wall: number;
  /** The barrel's inner radius. */
  readonly radius: number;
  readonly from: number;
  readonly to: number;
  /** How long the plunger takes, moving steadily. */
  readonly seconds: number;
}

/** The gas's average temperature and its pressure as the plunger stops. */
export function squeeze(s: Squeeze, steps = 400): { temperature: number; pressure: number } {
  const [v0, v1, time] = [
    positive(s.from, "from"),
    positive(s.to, "to"),
    positive(s.seconds, "seconds"),
  ];
  const shares = ZEROS.map((j) => 4 / j ** 2);
  // The modes left out die away fastest: the last one kept stands for them all.
  shares[shares.length - 1]! += 1 - shares.reduce((a, b) => a + b, 0);
  const cv = GAS_CONSTANT / (AIR.gamma - 1);
  const h = time / steps;
  const rate = (v1 - v0) / time;
  let warm = ZEROS.map(() => 0);
  const mean = (w: readonly number[]) => s.wall + w.reduce((sum, x, k) => sum + shares[k]! * x, 0);
  /** Each mode after a step, for a steady heating rate: exact for its own decay. */
  const after = (w: readonly number[], T: number, v: number) => {
    const heating = (-(AIR.gamma - 1) * T * rate) / v;
    const spread = (AIR.conductivity * v) / (positive(s.moles, "moles") * cv);
    return w.map((x, k) => {
      const decay = (spread * ZEROS[k]! ** 2) / s.radius ** 2;
      const left = Math.exp(-decay * h);
      return x * left + (heating * (1 - left)) / decay;
    });
  };
  for (let i = 0; i < steps; i += 1) {
    const middle = v0 + rate * (i + 0.5) * h;
    const guess = after(warm, mean(warm), middle);
    warm = after(warm, (mean(warm) + mean(guess)) / 2, middle);
  }
  const temperature = mean(warm);
  return { temperature, pressure: gasPressure(s.moles, temperature, v1) };
}
