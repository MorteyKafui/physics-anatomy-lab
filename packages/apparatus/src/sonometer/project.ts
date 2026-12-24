/**
 * The three projection helpers the live layer needs, the same maths as the Anatomy kit's
 * iso-kit (kit/iso-kit.mjs, vendored unchanged and not type-checked here): a world point to the
 * drawing, a polyline to path data, and a move along the world axes as an SVG transform.
 */
export type Flat = [number, number];
export type Point3 = [number, number, number];

export interface Projection {
  readonly origin: readonly [number, number];
  readonly scale: number;
  readonly azimuth: number;
  readonly elevation: number;
}

const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);

/** A camera's sines and cosines, worked out once: a moving figure asks for hundreds of points a frame. */
const cameras = new WeakMap<Projection, readonly [number, number, number, number, number]>();
function cameraOf(p: Projection) {
  const had = cameras.get(p);
  if (had) return had;
  const [a, e] = [p.azimuth * RADIANS, p.elevation * RADIANS];
  const made = [Math.sin(a), Math.cos(a), Math.sin(e), Math.cos(e), p.scale * UNIT] as const;
  cameras.set(p, made);
  return made;
}

export function iso([x, y, z]: Point3, p: Projection): Flat {
  const [sa, ca, se, ce, k] = cameraOf(p);
  return [p.origin[0] + (x * sa - y * ca) * k, p.origin[1] + ((x * ca + y * sa) * se - z * ce) * k];
}

const tenth = (value: number) => Math.round(value * 10) / 10;

export function pathOf(points: Flat[], closed = false) {
  if (!points.length) return "";
  return (
    points.map(([x, y], at) => `${at ? "L" : "M"}${tenth(x)} ${tenth(y)}`).join("") +
    (closed ? "Z" : "")
  );
}

const fine = (value: number) => Math.round(value * 100) / 100;

export function translateAlong(p: Projection, by: Point3) {
  const o = iso([0, 0, 0], p);
  const m = iso(by, p);
  return `translate(${fine(m[0] - o[0])} ${fine(m[1] - o[1])})`;
}
