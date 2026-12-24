/**
 * The laser and slits' numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and what it gives. There are two slides: slits to set, whose stripes are millimetres apart,
 * and a grating, whose spots are centimetres apart on a wide screen. Kept apart from React so it is
 * tested on its own.
 */
import {
  BEAM,
  brightness,
  GAP_SHARE,
  LASER_SETUP,
  slitsOf,
  type Light,
} from "@pa/apparatus/laser-and-slits";
import {
  brightFringe,
  fringeSpacing,
  highestOrder,
  pathDifference,
  sineAt,
  singleSlitIntensity,
} from "@pa/physics";

import type { NumberSpec } from "../_screen/logic";

export type Slide = "slits" | "grating";

export interface SlitsState {
  /** Which slide is in the holder. Each keeps its own set-up while the other is in. */
  readonly slide: Slide;
  /** The laser's wavelength, nm. */
  readonly wavelength: number;
  /** How many slits are open, how far apart and how wide, mm. */
  readonly count: number;
  readonly spacing: number;
  readonly width: number;
  /** The grating's lines in each millimetre. */
  readonly lines: number;
  /** Slits to screen, cm. */
  readonly distance: number;
  /** Where the light meter's probe is, mm from the middle, on the slits' screen and the grating's. */
  readonly probe: number;
  readonly far: number;
  readonly on: boolean;
  /** A laser whose colour is being worked out (ADR 0071). */
  readonly veiled?: boolean;
}

/** What an eye can see. */
export const WAVELENGTH = {
  min: 400,
  max: 700,
  step: 1,
  decimals: 0,
  fine: 1,
  coarse: 10,
} as const;
/** Laser diodes and pointers a school can buy: violet, blue, green and red. */
export const LASERS = [405, 450, 532, 650] as const;
export const SPACING = {
  min: 0.1,
  max: 0.3,
  step: 0.01,
  decimals: 2,
  fine: 0.01,
  coarse: 0.05,
} as const;
export const WIDTH = {
  min: 0.02,
  max: 0.08,
  step: 0.01,
  decimals: 2,
  fine: 0.01,
  coarse: 0.01,
} as const;
/** The gratings schools have, and any between. */
export const LINES = {
  min: 100,
  max: 600,
  step: 10,
  decimals: 0,
  fine: 10,
  coarse: 100,
} as const;
export const GRATINGS = [100, 300, 600] as const;
export const DISTANCE = {
  min: LASER_SETUP.near * 100,
  max: LASER_SETUP.far * 100,
  step: 1,
  decimals: 0,
  fine: 1,
  coarse: 10,
} as const;
export const PROBE = {
  min: -15,
  max: 15,
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 1,
} as const;
export const FAR = { min: -200, max: 200, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;
export const COUNTS = [1, 2, 3, 5] as const;

/** It opens on the bright middle, with everything about the stripes still to find. */
export const INITIAL: SlitsState = {
  slide: "slits",
  wavelength: 650,
  count: 2,
  spacing: 0.2,
  width: 0.04,
  lines: 100,
  distance: 60,
  probe: 0,
  far: 0,
  on: true,
};
export const INITIAL_GRATING: SlitsState = { ...INITIAL, slide: "grating" };

const isGrating = (s: SlitsState) => s.slide === "grating";
/** Where the probe is on the screen that is up, mm, and that screen's own steps. */
export const placeOf = (s: SlitsState) => (isGrating(s) ? s.far : s.probe);
export const placesOf = (s: SlitsState): NumberSpec => (isGrating(s) ? FAR : PROBE);
export const withPlace = (s: SlitsState, mm: number): SlitsState =>
  isGrating(s) ? { ...s, far: mm } : { ...s, probe: mm };

/** The set-up as the figure takes it, in SI units. */
export const lightOf = (s: SlitsState): Light => {
  const spacing = isGrating(s) ? 1e-3 / s.lines : s.spacing * 1e-3;
  return {
    wavelength: s.wavelength * 1e-9,
    // For a grating, two neighbours of its hundreds of lines.
    count: isGrating(s) ? 2 : s.count,
    spacing,
    width: isGrating(s) ? spacing * GAP_SHARE : s.width * 1e-3,
    grating: isGrating(s),
    veiled: Boolean(s.veiled),
    distance: s.distance / 100,
    on: s.on,
  };
};

export interface SlitsReadings {
  /** Brightness at the probe, as a share of the middle's. */
  readonly level: number;
  /** Bright stripe to bright stripe, mm; undefined for one slit, which makes none. */
  readonly fringe: number | undefined;
  /** How much longer one path is than its neighbour's at the probe, in wavelengths. */
  readonly waves: number;
  /** The same, nm. */
  readonly path: number;
  /** The first dark place of one slit's own light, mm from the middle. */
  readonly envelope: number;
  /** What one slit alone gives at the probe, as a share of the middle's. */
  readonly alone: number;
}

export function readingsOf(s: SlitsState): SlitsReadings {
  const l = lightOf(s);
  const y = placeOf(s) * 1e-3;
  const path = l.count > 1 ? Math.abs(pathDifference(y, l.distance, l.spacing)) : 0;
  return {
    level: brightness(l, y),
    fringe: l.count > 1 ? fringeSpacing(l.wavelength, l.distance, l.spacing) * 1e3 : undefined,
    waves: path / l.wavelength,
    path: path * 1e9,
    envelope: fringeSpacing(l.wavelength, l.distance, l.width) * 1e3,
    alone: singleSlitIntensity(slitsOf(l), sineAt(y, l.distance)),
  };
}

/**
 * Where the n-th bright stripe or spot is, mm from the middle, or the dark place for a number ending
 * in a half; undefined where the light would have to leave at over a right angle.
 */
export function stripeAt(s: SlitsState, n: number): number | undefined {
  const l = lightOf(s);
  const y = brightFringe(n, l.wavelength, l.distance, l.spacing);
  return y === undefined ? undefined : y * 1e3;
}

/** How many spots a grating has on each side, on the screen or off it. */
export const spotsOf = (s: SlitsState) => {
  const l = lightOf(s);
  return highestOrder(l.wavelength, l.spacing);
};

/** Brightness across the screen, mm against 0 to 1. */
export function brightnessCurve(s: SlitsState): [number, number][] {
  const l = lightOf(s);
  const { min, max, step } = placesOf(s);
  return Array.from({ length: Math.round((max - min) / step) * 2 + 1 }, (_, i) => {
    const y = Number((min + (i * step) / 2).toFixed(2));
    return [y, brightness(l, y * 1e-3)];
  });
}

/** How far apart the stripes are, or how far out the first spot is, at each distance: cm against mm. */
export function fringeCurve(s: SlitsState): [number, number][] {
  return [0.01, DISTANCE.max].map((distance) => {
    const at = { ...s, distance };
    return [distance, (isGrating(s) ? stripeAt(at, 1) : readingsOf(at).fringe) ?? 0];
  });
}

/** Two slits' light at the probe cancels: half a wave out, or as near as the probe's step comes. */
export const isDark = (s: SlitsState) => {
  const r = readingsOf(s);
  return !isGrating(s) && s.on && s.count === 2 && r.level < 0.02 && r.alone > 0.1;
};

/** The probe is on a bright stripe, or in a grating's spot, other than the middle one. */
export const isBright = (s: SlitsState) => {
  const r = readingsOf(s);
  const order = Math.round(r.waves);
  if (!s.on || order < 1) return false;
  if (!isGrating(s)) return s.count > 1 && Math.abs(r.waves - order) < 0.04 && r.alone > 0.1;
  const at = stripeAt(s, order);
  return at !== undefined && Math.abs(Math.abs(s.far) - at) < BEAM * 1e3 && r.alone > 0.01;
};
