/**
 * Floating and sinking's numbers, all from @pa/physics (AGENTS.md rule 1): what hangs from the
 * newtonmeter, and what the balance under the beaker gains. Kept apart from React so it is tested on
 * its own. The screen works in centimetres and grams a cubic centimetre.
 */
import {
  BLOCK_WIDE,
  LIQUIDS,
  MATERIALS,
  type Liquid,
  type Material,
} from "@pa/apparatus/floating-and-sinking";
import { hungBlock, pinHeld } from "@pa/physics";

export { LIQUIDS, MATERIALS, type Liquid, type Material };
export interface FloatState {
  readonly material: Material;
  readonly liquid: Liquid;
  /** cm. */
  readonly height: number;
  /** The hole in it, % of its volume. */
  readonly hollow: number;
  /** How far down the thread lets its bottom go below the surface, cm. */
  readonly down: number;
  /** The density of the unmarked metal, g/cm³. */
  readonly secret: number;
}
const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const DOWN = spec(0, 10, 0.1, 1, 1);
export const HEIGHT = spec(1, 4.5, 0.5, 1, 1);
export const HOLLOW = spec(0, 95, 1, 0, 10);

export const INITIAL: FloatState = {
  material: "aluminium",
  liquid: "water",
  height: 4,
  hollow: 0,
  down: 0,
  secret: 0,
};

/** g/cm³ at 20 °C (ice at 0 °C); wood and cork vary a good deal from piece to piece. */
export const SOLID: Readonly<Record<Exclude<Material, "unmarked">, number>> = {
  cork: 0.24,
  pine: 0.5,
  ice: 0.917,
  polythene: 0.95,
  aluminium: 2.7,
  iron: 7.87,
};
export const FLUID: Readonly<Record<Liquid, number>> = {
  ethanol: 0.789,
  oil: 0.92,
  water: 0.998,
  sea: 1.025,
  glycerol: 1.261,
  mercury: 13.55,
};
export const G = 9.81;
/** The block's level area, m². */
const AREA = (BLOCK_WIDE / 100) ** 2;

export const solidOf = (s: FloatState) =>
  s.material === "unmarked" ? s.secret : SOLID[s.material];
/** All its mass over all its volume, hole and all, g/cm³. */
export const densityOf = (s: FloatState) => solidOf(s) * (1 - s.hollow / 100);
/** cm³. */
export const volumeOf = (s: FloatState) => BLOCK_WIDE ** 2 * s.height;
export const massOf = (s: FloatState) => densityOf(s) * volumeOf(s);

export function hungOf(s: FloatState) {
  const h = hungBlock(
    { area: AREA, height: s.height / 100, density: densityOf(s) * 1000 },
    FLUID[s.liquid] * 1000,
    s.down / 100,
    G,
  );
  return { ...h, depth: h.depth * 100, under: h.under * 100 };
}
/** What the balance has gained since it was set to zero, g: the liquid is pushed down as hard. */
export const gramsOf = (s: FloatState) => (hungOf(s).upthrust / G) * 1000;
/** It would float here, were it let down far enough. */
export const wouldFloat = (s: FloatState) => densityOf(s) < FLUID[s.liquid];
/** cm³ of liquid pushed aside. */
export const asideOf = (s: FloatState) => BLOCK_WIDE ** 2 * hungOf(s).under;

// ---------- a pin on water ----------
/** Clean water at 20 °C, N/m, and a steel pin that water meets at a right angle. */
const SURFACE = { tension: 0.0728, contact: Math.PI / 2, liquid: FLUID.water * 1000 };
const STEEL = 7850;
/** What water can hold up of a steel pin so many mm thick, as a share of the pin's weight. */
export function pinShare(mm: number) {
  const radius = mm / 2000;
  const weight = STEEL * G * Math.PI * radius ** 2;
  return { formula: SURFACE.liquid / STEEL, full: pinHeld({ ...SURFACE, radius }, G) / weight };
}

// ---------- numbers as they are read ----------
const none = (v: number, places: number) => (Math.abs(v) < 0.5 * 10 ** -places ? 0 : v);
export const newtons = (f: number) => `${none(f, 2).toFixed(2)} N`;
export const grams = (g: number) => `${none(g, 1).toFixed(1)} g`;
export const dense = (d: number) => `${d.toFixed(d >= 10 ? 2 : 3)} g/cm³`;
export type Is = "out" | "floats" | "partly" | "under";
export const isOf = (s: FloatState): Is => {
  const h = hungOf(s);
  return h.under === 0 ? "out" : h.floats ? "floats" : h.under < s.height ? "partly" : "under";
};
