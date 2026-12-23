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

export function iso([x, y, z]: Point3, p: Projection): Flat {
  const a = p.azimuth * RADIANS;
  const e = p.elevation * RADIANS;
  const k = p.scale * UNIT;
  return [
    p.origin[0] + (x * Math.sin(a) - y * Math.cos(a)) * k,
    p.origin[1] + ((x * Math.cos(a) + y * Math.sin(a)) * Math.sin(e) - z * Math.cos(e)) * k,
  ];
}

const tenth = (value: number) => {
  const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return text === "-0" ? "0" : text;
};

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
