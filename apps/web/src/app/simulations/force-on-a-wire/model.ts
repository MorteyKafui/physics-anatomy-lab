/**
 * The force on a wire's numbers, all from @pa/physics (AGENTS.md rule 1): the field between the magnets,
 * the force, and what the balance under them shows. Kept apart from React so it is tested on its own.
 * The screen works in centimetres, degrees and millinewtons; the physics in SI units.
 */
import { POLES } from "@pa/apparatus/force-on-a-wire";
import { magnetField, straightForce, wireForce, type PoleMagnets } from "@pa/physics";

export interface WireState {
  /** A; positive along the wire, toward the viewer when it lies along the poles. */
  readonly current: number;
  /** The level part of the wire, cm. */
  readonly wire: number;
  /** Between the wire and the field, degrees. */
  readonly angle: number;
  /** Between the poles, cm. */
  readonly gap: number;
  /** The poles have changed places. */
  readonly swapped: boolean;
}

const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const CURRENT = spec(-10, 10, 0.5, 1, 2);
export const WIRE = spec(1, 10, 0.5, 1, 2);
export const ANGLE = spec(0, 90, 1, 0, 10);
export const GAP = spec(2, 6, 0.5, 1, 1);

export const INITIAL: WireState = { current: 4, wire: 3, angle: 90, gap: 4, swapped: false };

/** Ordinary ferrite magnets, as schools have, T. */
const REMANENCE = 0.4;
/** The strength of gravity that the balance is set for, N/kg. */
export const G = 9.81;
/** The wire keeps this clear of the magnets at each end, cm. */
const CLEAR = 0.2;

export const magnetsOf = (gap: number): PoleMagnets => ({
  length: POLES.length / 100,
  height: POLES.height / 100,
  depth: POLES.depth / 100,
  gap: gap / 100,
  remanence: REMANENCE,
});

/** The least angle to the field a wire can be turned to before its ends touch the magnets, degrees. */
export function leastAngle(s: Pick<WireState, "wire" | "gap">): number {
  const share = (s.gap / 2 - CLEAR) / (s.wire / 2);
  return share >= 1 ? 0 : Math.ceil((Math.acos(share) * 180) / Math.PI);
}
/** Whatever is changed, the wire is turned back until it is clear of the magnets. */
export const settled = (s: WireState): WireState => ({
  ...s,
  angle: Math.max(s.angle, leastAngle(s)),
});

const RAD = Math.PI / 180;
const fields = new Map<number, number>();
/** The field in the middle of the gap, T. */
export function fieldOf(gap: number): number {
  let b = fields.get(gap);
  if (b === undefined) fields.set(gap, (b = magnetField(magnetsOf(gap), 0, 0, 0).y));
  return b;
}
/** The force on the wire, N: up is more than 0. */
export const forceOf = (s: WireState): number =>
  // Along the field there is none; a sum of tiny parts would leave a trace.
  s.current === 0 || s.angle === 0
    ? 0
    : (s.swapped ? -1 : 1) * wireForce(magnetsOf(s.gap), s.wire / 100, s.current, s.angle * RAD);
/** And by F = BIL sin θ. */
export const formulaOf = (s: WireState): number =>
  s.current === 0 || s.angle === 0
    ? 0
    : (s.swapped ? -1 : 1) * straightForce(fieldOf(s.gap), s.current, s.wire / 100, s.angle * RAD);
/** What the balance shows, g: pushed up, the wire pushes the magnets down as hard. */
export const gramsOf = (s: WireState) => (forceOf(s) / G) * 1e3;

// ---------- the field's lines, seen from the end ----------
/** Between lines, as a share of the field times the distance across them: 60 mT and 4 mm. */
const BETWEEN = 60e-3 * 4;
/**
 * The wire's own field is some 1 mT where the magnets' is 60, too little to bend a line that can be
 * seen. It is drawn as if 10 A cancelled 60 mT at this distance from the wire, mm, and the screen says
 * that it is drawn stronger.
 */
const CANCELS = 7;
const CELL = 1;

/** The lines of the magnets' field and the wire's together, between the poles, in mm with y down. */
export function linesOf(s: WireState): string {
  const half = s.gap * 5 - 0.5;
  const high = (POLES.height * 10) / 2 + 6;
  const b = fieldOf(s.gap) * (s.swapped ? -1 : 1);
  // Only what crosses the page bends the lines.
  const wire = ((60e-3 * CANCELS) / 10) * s.current * Math.sin(s.angle * RAD);
  const nx = Math.round((2 * half) / CELL);
  const nz = Math.round((2 * high) / CELL);
  const at = (i: number, j: number) => {
    const [y, z] = [-half + (2 * half * i) / nx, -high + (2 * high * j) / nz];
    // A line of the field is where this is the same; past the poles the field is drawn fading.
    const over = Math.max(0, Math.abs(z) - (POLES.height * 10) / 2);
    const even = Math.sign(z) * (Math.min(Math.abs(z), (POLES.height * 10) / 2) + over * 0.6);
    return b * even - wire * Math.log(Math.max(2.2, Math.hypot(y, z)));
  };
  const grid = Array.from({ length: nz + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => at(i, j)),
  );
  const all = grid.flat();
  const [low, top] = [Math.min(...all), Math.max(...all)];
  const [dx, dz] = [(2 * half) / nx, (2 * high) / nz];
  let out = "";
  for (let level = Math.ceil(low / BETWEEN - 0.5) + 0.5; level * BETWEEN < top; level += 1) {
    const v = level * BETWEEN;
    for (let j = 0; j < nz; j += 1)
      for (let i = 0; i < nx; i += 1) {
        const [p, q, r, t] = [
          grid[j]![i]! - v,
          grid[j]![i + 1]! - v,
          grid[j + 1]![i + 1]! - v,
          grid[j + 1]![i]! - v,
        ];
        if (p > 0 === q > 0 && q > 0 === r > 0 && r > 0 === t > 0) continue;
        const [x, z] = [-half + i * dx, -high + j * dz];
        const cut: (readonly [number, number])[] = [];
        if (p > 0 !== q > 0) cut.push([x + (dx * p) / (p - q), z]);
        if (q > 0 !== r > 0) cut.push([x + dx, z + (dz * q) / (q - r)]);
        if (r > 0 !== t > 0) cut.push([x + (dx * t) / (t - r), z + dz]);
        if (t > 0 !== p > 0) cut.push([x, z + (dz * p) / (p - t)]);
        for (let k = 0; k + 1 < cut.length; k += 2) {
          const [[x0, z0], [x1, z1]] = [cut[k]!, cut[k + 1]!];
          out += `M${x0.toFixed(1)} ${(-z0).toFixed(1)}L${x1.toFixed(1)} ${(-z1).toFixed(1)}`;
        }
      }
  }
  return out;
}

// ---------- numbers as they are read ----------
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  return v.toFixed(Math.min(6, Math.max(0, places))).replace("-", "−");
}
export const mT = (b: number) => `${significant(b * 1e3)} mT`;
/** To the balance's own hundredth of a gram, with no −0.00. */
export const gramsText = (g: number) =>
  `${(Math.abs(g) < 0.005 ? 0 : g).toFixed(2).replace("-", "−")} g`;
export const mN = (f: number) => `${Math.abs(f) < 5e-6 ? "0" : significant(Math.abs(f) * 1e3)} mN`;
export const ampsText = (i: number) => `${i.toFixed(1).replace("-", "−")} A`;
export type Way = "up" | "down" | "none";
export const wayOf = (s: WireState): Way => {
  const f = forceOf(s);
  return Math.abs(f) < 5e-6 ? "none" : f > 0 ? "up" : "down";
};
