/**
 * The glass's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and what
 * it gives. Kept apart from React so it is tested on its own.
 */
import {
  APEX,
  roundIndex,
  STEEPEST,
  THICK,
  type GlassSetup,
  type Shape,
} from "@pa/apparatus/glass-and-prism";
import {
  apparentDepth,
  blockShift,
  criticalAngle,
  leastDeviation,
  prismDeviation,
  reflectedShare,
  refractedAngle,
  refractiveIndex,
  type Clear,
} from "@pa/physics";

export type GlassState = GlassSetup;

export const ANGLE = {
  min: 0,
  max: STEEPEST,
  step: 0.5,
  decimals: 1,
  fine: 0.5,
  coarse: 5,
} as const;
export const SHAPES = ["block", "half", "prism", "pin"] as const satisfies readonly Shape[];
export const MATERIALS = ["water", "acrylic", "crown", "flint"] as const satisfies readonly Clear[];
export const ROUNDS = ["air", "water"] as const;
/** White, and the colours of lasers a school can buy, nm. */
export const LIGHTS = ["white", 650, 532, 450] as const;
/** Yellow light, nm, in which an index is given when the light is white. */
export const YELLOW = 589;
/** The ends of the colours white light is measured across, red and violet, nm. */
export const ENDS = [656.3, 430] as const;

/** It opens on a ray that bends, with what is special about each block still to find. */
export const INITIAL: GlassState = {
  shape: "block",
  angle: 40,
  material: "crown",
  round: "air",
  light: 650,
};
/** The pin is looked at from the air, so there is no dish of water round its block. */
export const fitted = (s: GlassState): GlassState =>
  s.shape === "pin" && s.round !== "air" ? { ...s, round: "air" } : s;

export const wavelengthOf = (s: GlassState) => (s.light === "white" ? YELLOW : s.light);
export const indexOf = (s: GlassState) => refractiveIndex(s.material, wavelengthOf(s));
/** The index of what is round the block. */
export const aroundOf = (s: GlassState) => roundIndex(s, wavelengthOf(s));
/** How many times slower light is in the block than round it: all that the bending depends on. */
export const ratioOf = (s: GlassState) => indexOf(s) / aroundOf(s);

export interface GlassReadings {
  readonly index: number;
  /** The angle past the face where it is measured, or undefined where all the light is reflected. */
  readonly next: number | undefined;
  /** How far the light that leaves has been turned; undefined where it is trapped. */
  readonly turned: number | undefined;
  /** Red to violet as they leave a prism, degrees; undefined where either is trapped. */
  readonly spread: number | undefined;
  /** How deep the pin behind the block looks, mm. */
  readonly depth: number | undefined;
  /** How far a block moves the ray sideways, mm. */
  readonly shift: number | undefined;
  readonly critical: number;
  /** The share reflected at the first face, or for the half round at its flat one. */
  readonly reflected: number;
  /** The least this prism can turn the light. */
  readonly least: { readonly angle: number; readonly deviation: number };
}

export function readingsOf(s: GlassState): GlassReadings {
  const n = ratioOf(s);
  const out = s.shape === "half";
  const next = out ? refractedAngle(s.angle, n, 1) : refractedAngle(s.angle, 1, n);
  const ends = ENDS.map((nm) =>
    prismDeviation(refractiveIndex(s.material, nm) / roundIndex(s, nm), APEX, s.angle),
  );
  return {
    index: indexOf(s),
    next,
    turned:
      s.shape === "block" || s.shape === "pin"
        ? 0
        : s.shape === "prism"
          ? prismDeviation(n, APEX, s.angle)
          : next === undefined
            ? undefined
            : next - s.angle,
    spread:
      s.shape === "prism" && ends[0] !== undefined && ends[1] !== undefined
        ? ends[1] - ends[0]
        : undefined,
    depth: s.shape === "pin" ? apparentDepth(n, THICK, s.angle) : undefined,
    shift: s.shape === "block" ? blockShift(n, THICK, s.angle) : undefined,
    critical: criticalAngle(n),
    reflected: out ? reflectedShare(s.angle, n, 1) : reflectedShare(s.angle, 1, n),
    least: leastDeviation(n, APEX),
  };
}

/** Whether all the light is reflected inside: at the half round's flat face, or a prism's second. */
export const trapped = (s: GlassState) => {
  const r = readingsOf(s);
  return s.shape === "half" ? r.next === undefined : s.shape === "prism" && r.turned === undefined;
};

const sweep = <T>(from: number, to: number, value: (deg: number) => T | undefined) =>
  Array.from({ length: 171 }, (_, i) => from + ((to - from) * i) / 170).flatMap(
    (d): [number, T][] => {
      const v = value(d);
      return v === undefined ? [] : [[d, v]];
    },
  );

/** The angle past the face against the angle before it, degrees. */
export const bendCurve = (s: GlassState): [number, number][] => {
  const last = s.shape === "half" ? readingsOf(s).critical : 90;
  return sweep(0, last - 1e-6, (angle) => readingsOf({ ...s, angle }).next);
};
/** sin of the angle outside against sin of the angle in the glass: a straight line of slope n. */
export const sineCurve = (s: GlassState): [number, number][] => {
  const n = ratioOf(s);
  return [
    [0, 0],
    [1 / n, 1],
  ];
};
/** The sines for the set-up: in the glass, and outside it. */
export function sinesOf(s: GlassState): [number, number] {
  const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
  const n = ratioOf(s);
  if (s.shape === "half") return [sin(s.angle), n * sin(s.angle)];
  return [sin(s.angle) / n, sin(s.angle)];
}
/** How far a 60° prism of this turns this light, against the angle it arrives at. */
export const prismCurve = (s: GlassState): [number, number][] =>
  sweep(0, 89.9, (angle) => prismDeviation(ratioOf(s), APEX, angle));
