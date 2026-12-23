/**
 * The lenses' numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and
 * what it gives. Kept apart from React so it is tested on its own. Every length is in cm.
 */
import { LENS_BENCH, LENS_WIDTH, LETTER } from "@pa/apparatus/lenses";
import { defocusBlur, imageDistance, lightThrough, sharpRange } from "@pa/physics";

export interface LensState {
  /** Slide to lens. */
  readonly object: number;
  readonly focalLength: number;
  /** Lens to screen. */
  readonly screen: number;
  /** The width of the lens left open. */
  readonly opening: number;
  /** A card covers the top half of the lens. */
  readonly half: boolean;
}

export const OBJECT = {
  min: LENS_BENCH.object[0],
  max: LENS_BENCH.object[1],
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 1,
} as const;
export const SCREEN = {
  min: LENS_BENCH.screen[0],
  max: LENS_BENCH.screen[1],
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 1,
} as const;
export const OPENING = {
  min: 0.5,
  max: LENS_WIDTH,
  step: 0.1,
  decimals: 1,
  fine: 0.1,
  coarse: 0.5,
} as const;
/** The lenses in a school's box. */
export const FOCAL = [10, 15, 20] as const;
/** Each point spread over less than half a millimetre looks sharp, as in the lens experiments. */
export const SHARP = 0.05;

/** It opens on a blurred patch, with the picture still to find. */
export const INITIAL: LensState = {
  object: 25,
  focalLength: 15,
  screen: 25,
  opening: 4,
  half: false,
};

export interface LensReadings {
  /** Where the picture is, cm behind the lens: negative in front of it, undefined at the focus. */
  readonly image: number | undefined;
  /** The picture's size over the letter's, for one a screen can catch. */
  readonly times: number | undefined;
  /** How far each point of the letter spreads on the screen, cm. */
  readonly blur: number;
  readonly sharp: boolean;
  readonly range: { from: number; to: number } | undefined;
  /** The share of the whole lens's light that gets through. */
  readonly light: number;
}

export function readingsOf(s: LensState): LensReadings {
  const image = s.object === s.focalLength ? undefined : imageDistance(s.object, s.focalLength);
  const real = image !== undefined && image > 0;
  const blur = defocusBlur(s.object, s.focalLength, s.screen, s.opening);
  return {
    image,
    times: real ? image / s.object : undefined,
    blur,
    sharp: real && blur <= SHARP,
    range: sharpRange(s.object, s.focalLength, s.opening, SHARP),
    light: lightThrough(s.opening, LENS_WIDTH, s.half),
  };
}

/** The screen's place nearest the picture, for one that lands on the bench. */
export function focused(s: LensState): number | undefined {
  const { image } = readingsOf(s);
  if (image === undefined || image < SCREEN.min || image > SCREEN.max) return undefined;
  return Number(image.toFixed(1));
}

/** The letter's height on the slide, cm. */
export const LETTER_HEIGHT = 2 * LETTER.half;

/** Where the picture is for each place of the slide, cm against cm. */
export function placeCurve(s: LensState): [number, number][] {
  const from = s.focalLength * 1.02;
  return Array.from({ length: 161 }, (_, i) => {
    // Close together where the line is steep.
    const u = from + (OBJECT.max - from) * (i / 160) ** 2;
    return [u, imageDistance(u, s.focalLength)];
  });
}

/** How far each point spreads at each place of the screen, cm against mm. */
export function blurCurve(s: LensState): [number, number][] {
  const at = (d: number): [number, number] => [
    d,
    defocusBlur(s.object, s.focalLength, d, s.opening) * 10,
  ];
  const { image } = readingsOf(s);
  // Two straight lines that meet at the picture.
  const turn = image !== undefined && image > 0.01 && image < 55 ? [image] : [];
  return [0.01, ...turn, 55].map(at);
}

/** 1/v against 1/u: a straight line that meets both axes at 1/f, in cm⁻¹. */
export function straightCurve(s: LensState): [number, number][] {
  const p = 1 / s.focalLength;
  return [
    [0, p],
    [p, 0],
  ];
}
