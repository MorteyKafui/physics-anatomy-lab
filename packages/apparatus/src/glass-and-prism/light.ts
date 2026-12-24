/**
 * The light on the paper, from @pa/physics: every part of the ray's path through the block for each
 * colour in it. In the plan, x is to the right and y away from the viewer, in mm. Light always arrives
 * at (0, 0), on a face that lies along x, so one protractor serves every block.
 */
import {
  apparentDepth,
  refractedAngle,
  refractiveIndex,
  throughDish,
  traceThrough,
  type Beam,
  type Clear,
  type Outline,
  type Spot,
} from "@pa/physics";

import { inkOf } from "../laser-and-slits/light";

/** "pin" is a wide block with a pin standing behind it, to be looked at through the glass. */
export type Shape = "block" | "prism" | "half" | "pin";
export interface GlassSetup {
  readonly shape: Shape;
  /** From the normal, degrees; the ray comes from the left, or the eye is there. */
  readonly angle: number;
  readonly material: Clear;
  /** What is round the block: air, or water in a round glass dish. */
  readonly round: "air" | "water";
  /** Its material is not to be told by its colour (a puzzle's). */
  readonly unmarked?: boolean;
  /** A wavelength, nm, or white. */
  readonly light: number | "white";
}

/** How far the lamp's slit is from where the light meets the glass, mm. */
export const LAMP = 118;
/** The dish of water, mm: the ray box is outside it, and a ray to its middle goes in straight. */
export const DISH = 112;
const SIDE = 100;
/** The prism's face lies along x, its middle a little to the left, so light straight on meets one side. */
const LEFT = -58;
export const APEX = 60;
/** The block's thickness, and the half round's radius, mm. */
export const THICK = 64;
export const ROUND = 50;

const OUTLINES: Record<Shape, Outline> = {
  block: {
    corners: [
      [-38, -THICK],
      [82, -THICK],
      [82, 0],
      [-38, 0],
    ],
  },
  prism: {
    corners: [
      [LEFT + SIDE / 2, (-SIDE * Math.sqrt(3)) / 2],
      [LEFT + SIDE, 0],
      [LEFT, 0],
    ],
  },
  half: { radius: ROUND },
  pin: {
    corners: [
      [-80, -THICK],
      [80, -THICK],
      [80, 0],
      [-80, 0],
    ],
  },
};
/** The yellow light an index is given in when the light is white, nm. */
const YELLOW = 589;
/** The block's edge, going round. */
export const edgeOf = (shape: Shape): readonly Spot[] => {
  const outline = OUTLINES[shape];
  if ("corners" in outline) return outline.corners;
  return Array.from({ length: 37 }, (_, i): Spot => {
    const a = (Math.PI * i) / 36;
    return [ROUND * Math.cos(a), ROUND * Math.sin(a)];
  });
};

/** The colours white light is drawn with, nm: near enough together that they run into one another. */
const COLOURS = [430, 465, 500, 535, 570, 610, 655];
/** The faintest part of white light drawn, as a share of it. */
const FAINTEST = 0.03;
/** Colours no further apart than this, mm, are seen as white: about the width of the ray. */
const TOGETHER = 2;

export interface Ray extends Beam {
  /** Its colour on a screen, and how strongly it is drawn. */
  readonly ink: string;
  readonly strength: number;
  /** The index of what it is in: 1 in air. */
  readonly index: number;
}

/** The index of what is round the block, for a colour. */
export const roundIndex = (s: GlassSetup, nm: number) =>
  s.round === "water" ? refractiveIndex("water", nm) : 1;

/** The pin and what the eye makes of it: where the light leaves the glass, and where the pin seems. */
export function pinOf(s: GlassSetup) {
  const index = refractiveIndex(s.material, s.light === "white" ? YELLOW : s.light);
  const inside = (refractedAngle(s.angle, 1, index)! * Math.PI) / 180;
  return { index, exit: THICK * Math.tan(inside), seems: apparentDepth(index, THICK, s.angle) };
}
/** How far along its line the eye is, from the glass, mm. */
export const EYE = 104;
/** The light from the pin to an eye on the left, and to one as far round on the right. */
function pinRays(s: GlassSetup): Ray[] {
  const { index, exit } = pinOf(s);
  const a = (s.angle * Math.PI) / 180;
  const ink = s.light === "white" ? "#ffffff" : inkOf(s.light * 1e-9);
  // Straight in, the two are one.
  return (s.angle === 0 ? [-1] : [-1, 1]).flatMap((side): Ray[] => {
    const out: Spot = [side * Math.sin(a), Math.cos(a)];
    const at: Spot = [side * exit, 0];
    const long = Math.hypot(exit, THICK);
    const shared = { ink, power: 1, turns: 0, strength: side < 0 ? 1 : 0.45 };
    return [
      {
        ...shared,
        from: [0, -THICK],
        to: at,
        along: [at[0] / long, THICK / long],
        inside: true,
        route: "",
        index,
      },
      {
        ...shared,
        from: at,
        to: [at[0] + EYE * out[0], EYE * out[1]],
        along: out,
        inside: false,
        route: "t",
        index: 1,
      },
    ];
  });
}

/** The angle that points the ray box, or the eye, at a place in the plan. */
export function aimAt(s: GlassSetup, [x, y]: Spot, most: number): number {
  let [lo, hi] = [0, most];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const from = s.shape === "pin" ? -pinOf({ ...s, angle: mid }).exit : 0;
    if ((Math.atan2(from - x, Math.max(0, y)) * 180) / Math.PI > mid) lo = mid;
    else hi = mid;
  }
  return Math.round(lo * 2) / 2;
}

/** Every ray to draw, the arriving one first. */
export function raysOf(s: GlassSetup): Ray[] {
  if (s.shape === "pin") return pinRays(s);
  const a = (s.angle * Math.PI) / 180;
  const along: Spot = [Math.sin(a), -Math.cos(a)];
  const from: Spot = [-LAMP * along[0], -LAMP * along[1]];
  // Into the half round the light comes through its curved side, straight at the middle.
  const back = s.shape === "half" ? ROUND : 0;
  const entry = {
    from,
    at: [-back * along[0], -back * along[1]] as Spot,
    normal: (s.shape === "half" ? [-along[0], -along[1]] : [0, 1]) as Spot,
    along,
  };
  const trace = (nm: number, least?: number) => {
    const index = refractiveIndex(s.material, nm);
    const around = roundIndex(s, nm);
    const rays = traceThrough(OUTLINES[s.shape], entry, index / around, least)
      // What is sent straight back goes into the lamp, along the ray that came.
      .filter((b) => b.inside || b.along[0] * along[0] + b.along[1] * along[1] > -0.99999)
      .map((b): Ray => ({
        ...b,
        index: b.inside ? index : around,
        ink: inkOf(nm * 1e-9),
        // An eye sees a tenth of the light as about a third as bright.
        strength: Math.sqrt(b.power),
      }));
    if (s.round === "air") return rays;
    // In a dish of water, each ray outside the block goes on through the dish's wall into the air.
    return rays.flatMap((r, i): Ray[] => {
      if (i === 0) {
        const wall: Spot = [-DISH * along[0], -DISH * along[1]];
        return [
          { ...r, from: wall },
          { ...r, to: wall, index: 1, route: "a" },
        ];
      }
      if (r.inside || r.to) return [r];
      const out = throughDish(around, DISH, r.from, r.along);
      if (!out) return [];
      return [
        { ...r, to: out.at },
        { ...r, from: out.at, along: out.along, index: 1, route: `${r.route}a` },
      ];
    });
  };
  if (s.light !== "white") return trace(s.light);
  // The same part of the path in every colour: one white ray until they have come apart.
  const parts = new Map<string, Ray[]>();
  for (const nm of COLOURS)
    for (const ray of trace(nm, FAINTEST))
      parts.set(ray.route, [...(parts.get(ray.route) ?? []), ray]);
  return [...parts.values()].flatMap((rays) => {
    if (rays.length === COLOURS.length && apart(rays) < TOGETHER)
      return [{ ...rays[COLOURS.length >> 1]!, ink: "#ffffff" }];
    return rays.map((r) => ({ ...r, strength: r.strength * 0.8 }));
  });
}

/** How far apart the same ray in the first and the last colour comes to be, mm. */
function apart(rays: readonly Ray[]): number {
  const [a, b] = [rays[0]!, rays.at(-1)!];
  const [p, q] = [endOf(a, 130, 130), endOf(b, 130, 130)];
  return Math.max(
    Math.hypot(a.from[0] - b.from[0], a.from[1] - b.from[1]),
    Math.hypot(p[0] - q[0], p[1] - q[1]),
  );
}

/** The rays by colour, so each colour is laid over the others once, however many parts it is in. */
export function byColour(rays: readonly Ray[]): (readonly [ink: string, rays: Ray[]])[] {
  const all = new Map<string, Ray[]>();
  for (const r of rays) all.set(r.ink, [...(all.get(r.ink) ?? []), r]);
  return [...all];
}

/** Where a ray ends on a sheet reaching so far across and deep: at the next face, or the sheet's edge. */
export function endOf(ray: Beam, across: number, deep: number): Spot {
  if (ray.to) return ray.to;
  const [x, y] = ray.from;
  const [u, v] = ray.along;
  const far = Math.min(
    u ? ((u > 0 ? across : -across) - x) / u : Infinity,
    v ? ((v > 0 ? deep : -deep) - y) / v : Infinity,
  );
  return [x + u * far, y + v * far];
}
