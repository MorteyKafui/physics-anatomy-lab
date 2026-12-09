/**
 * The slotted masses on the sonometer's hanger. A school set has 0.5 kg and 0.1 kg slotted masses
 * on a 0.5 kg hanger, so any load from 0.5 kg to 5.0 kg in steps of 0.1 kg is the hanger, as many
 * 0.5 kg masses as fit, and up to four 0.1 kg masses on top.
 */

/** The hanger's own mass, kg. */
export const HANGER_KG = 0.5;
/** The lightest and heaviest loads the drawing can carry, kg. */
export const LOAD_RANGE = [0.5, 5] as const;

export interface MassStack {
  /** How many 0.5 kg masses are on the hanger. */
  readonly half: number;
  /** How many 0.1 kg masses are on top of them. */
  readonly tenth: number;
  /** The load this stack makes, hanger included, kg (the input rounded to 0.1 kg). */
  readonly load: number;
}

/** The masses that make a load, rounded to the nearest 0.1 kg and kept within LOAD_RANGE. */
export function massStack(load: number): MassStack {
  const kept = Number.isFinite(load) ? Math.min(LOAD_RANGE[1], Math.max(LOAD_RANGE[0], load)) : 0.5;
  const tenths = Math.round((kept - HANGER_KG) * 10);
  const half = Math.floor(tenths / 5);
  const tenth = tenths % 5;
  return { half, tenth, load: Math.round((HANGER_KG + half * 0.5 + tenth * 0.1) * 10) / 10 };
}
