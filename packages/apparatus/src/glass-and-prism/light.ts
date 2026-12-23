/**
 * The light on the paper, from @pa/physics: every part of the ray's path through the block for each
 * colour in it. In the plan, x is to the right and y away from the viewer, in mm. Light always arrives
 * at (0, 0), on a face that lies along x, so one protractor serves every block.
 */
import {
  refractiveIndex,
  traceThrough,
  type Beam,
  type Clear,
  type Outline,
  type Spot,
} from "@pa/physics";

import { inkOf } from "../laser-and-slits/light";

export type Shape = "block" | "prism" | "half";
export interface GlassSetup {
  readonly shape: Shape;
  /** From the normal, degrees; the ray comes from the left. */
  readonly angle: number;
  readonly material: Clear;
  /** A wavelength, nm, or white. */
  readonly light: number | "white";
}

/** How far the lamp's slit is from where the light meets the glass, mm. */
export const LAMP = 118;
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
};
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

/** Every ray to draw, the arriving one first. */
export function raysOf(s: GlassSetup): Ray[] {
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
    return (
      traceThrough(OUTLINES[s.shape], entry, index, least)
        // What is sent straight back goes into the lamp, along the ray that came.
        .filter((b) => b.inside || b.along[0] * along[0] + b.along[1] * along[1] > -0.99999)
        .map((b): Ray => ({
          ...b,
          index: b.inside ? index : 1,
          ink: inkOf(nm * 1e-9),
          // An eye sees a tenth of the light as about a third as bright.
          strength: Math.sqrt(b.power),
        }))
    );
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
