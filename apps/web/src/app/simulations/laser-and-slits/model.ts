/**
 * The laser and slits' numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and what it gives. Kept apart from React so it is tested on its own.
 */
import { LASER_SETUP, brightness, slitsOf, type Light } from "@pa/apparatus/laser-and-slits";
import { fringeSpacing, pathDifference, sineAt, singleSlitIntensity } from "@pa/physics";

export interface SlitsState {
  /** The laser's wavelength, nm. */
  readonly wavelength: number;
  /** How many slits are open, and how far apart, mm. */
  readonly count: number;
  readonly spacing: number;
  /** Slits to screen, cm. */
  readonly distance: number;
  /** Where the light meter's probe is, mm from the middle of the screen. */
  readonly probe: number;
  readonly on: boolean;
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
export const COUNTS = [1, 2, 3, 5] as const;

/** It opens on the bright middle, with everything about the stripes still to find. */
export const INITIAL: SlitsState = {
  wavelength: 650,
  count: 2,
  spacing: 0.2,
  distance: 60,
  probe: 0,
  on: true,
};

/** The set-up as the figure takes it, in SI units. */
export const lightOf = (s: SlitsState): Light => ({
  wavelength: s.wavelength * 1e-9,
  count: s.count,
  spacing: s.spacing * 1e-3,
  distance: s.distance / 100,
  on: s.on,
});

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
  const y = s.probe * 1e-3;
  const path = s.count > 1 ? Math.abs(pathDifference(y, l.distance, l.spacing)) : 0;
  return {
    level: brightness(l, y),
    fringe: s.count > 1 ? fringeSpacing(l.wavelength, l.distance, l.spacing) * 1e3 : undefined,
    waves: path / l.wavelength,
    path: path * 1e9,
    envelope: fringeSpacing(l.wavelength, l.distance, LASER_SETUP.slitWidth) * 1e3,
    alone: singleSlitIntensity(slitsOf(l), sineAt(y, l.distance)),
  };
}

/** Brightness across the screen, mm against 0 to 1. */
export function brightnessCurve(s: SlitsState): [number, number][] {
  const l = lightOf(s);
  const step = PROBE.step / 2;
  return Array.from({ length: Math.round((PROBE.max - PROBE.min) / step) + 1 }, (_, i) => {
    const y = Number((PROBE.min + i * step).toFixed(2));
    return [y, brightness(l, y * 1e-3)];
  });
}

/** How far apart the stripes are at each distance of the screen, cm against mm. */
export function fringeCurve(s: SlitsState): [number, number][] {
  return [0.01, DISTANCE.max].map((distance) => [
    distance,
    readingsOf({ ...s, distance }).fringe ?? 0,
  ]);
}

/** Two slits' light at the probe cancels: half a wave out, or as near as the probe's step comes. */
export const isDark = (s: SlitsState) => {
  const r = readingsOf(s);
  return s.on && s.count === 2 && r.level < 0.02 && r.alone > 0.1;
};

/** The probe is on a bright stripe other than the middle one. */
export const isBright = (s: SlitsState) => {
  const r = readingsOf(s);
  const order = Math.round(r.waves);
  return s.on && s.count > 1 && order >= 1 && Math.abs(r.waves - order) < 0.04 && r.alone > 0.1;
};
