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
const COLOURS = [420, 450, 480, 510, 540, 570, 600, 630, 670];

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
  const white = s.light === "white";
  const colours = s.light === "white" ? COLOURS : [s.light];
  return colours.flatMap((nm, i) => {
    const index = refractiveIndex(s.material, nm);
    return traceThrough(OUTLINES[s.shape], entry, index)
      .slice(white && i > 0 ? 1 : 0)
      .map((b, k) => ({
        ...b,
        index: b.inside ? index : 1,
        ink: white && i === 0 && k === 0 ? "#ffffff" : inkOf(nm * 1e-9),
        // An eye sees a tenth of the light as about a third as bright.
        strength: Math.sqrt(b.power) * (white && !(i === 0 && k === 0) ? 0.62 : 1),
      }));
  });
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
