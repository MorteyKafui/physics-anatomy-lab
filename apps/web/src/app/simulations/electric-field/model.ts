/**
 * The electric field's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up, what the probe
 * reads, and the lines drawn on the map. Kept apart from React so it is tested on its own. The screen
 * works in centimetres and nanocoulombs; the physics in metres and coulombs.
 */
import { REACH, type Movable } from "@pa/apparatus/electric-field";
import {
  chargedPlates,
  chargedSpheres,
  coulombForce,
  forceOn,
  plateField,
  pointField,
  surfaceCharge,
  type Conductors,
  type FieldAt,
  type Plates,
} from "@pa/physics";

import { snap } from "../_screen/logic";

export interface Ball {
  readonly x: number;
  readonly y: number;
  /** nC. */
  readonly q: number;
}
export type Look = "spheres" | "plates";
export interface FieldState {
  readonly look: Look;
  /** All three, of which the first `count` stand on the bench. */
  readonly balls: readonly [Ball, Ball, Ball];
  readonly count: number;
  readonly probe: { readonly x: number; readonly y: number };
  /** Between the plates, cm, and across them, V. */
  readonly gap: number;
  readonly volts: number;
}

/** A sphere's radius and a plate's length across the field, cm. */
export const RADIUS = 2;
export const PLATE = 20;
const CM = 0.01;
const NC = 1e-9;

/** How far from the middle a thing may stand, cm. */
export const EDGE = 16;
/** The nearest two spheres' middles may be, cm: half a centimetre of air, or two with a third there. */
export const NEAREST = { two: 4.5, three: 6 } as const;
/** The probe's tip keeps this clear of the metal, cm. */
const CLEAR = 0.5;
/** A place read back from a link is rounded, and is left where it is. */
const SLACK = 0.02;

export const CHARGE = { min: -10, max: 10, step: 0.5, decimals: 1, fine: 0.5, coarse: 2 } as const;
export const COUNT = { min: 1, max: 3, step: 1, decimals: 0, fine: 1, coarse: 1 } as const;
export const PLACE = {
  min: -EDGE,
  max: EDGE,
  step: 0.1,
  decimals: 1,
  fine: 0.5,
  coarse: 2,
} as const;
export const APART = {
  min: NEAREST.two,
  max: 24,
  step: 0.1,
  decimals: 1,
  fine: 0.5,
  coarse: 2,
} as const;
export const GAP = { min: 2, max: 20, step: 0.5, decimals: 1, fine: 0.5, coarse: 2 } as const;
export const VOLTS = {
  min: 0,
  max: 5000,
  step: 50,
  decimals: 0,
  fine: 50,
  coarse: 500,
} as const;

export const INITIAL: FieldState = {
  look: "spheres",
  balls: [
    { x: 0, y: 0, q: 5 },
    { x: 8, y: 0, q: -5 },
    { x: 0, y: 9, q: 5 },
  ],
  count: 1,
  probe: { x: 6, y: 0 },
  gap: 10,
  volts: 2000,
};
export const PLATES_INITIAL: FieldState = {
  ...INITIAL,
  look: "plates",
  probe: { x: 0, y: 0 },
};

export const standing = (s: FieldState): readonly Ball[] => s.balls.slice(0, s.count);

// ---------- what stands where ----------
const clamp = (v: number, most = EDGE) => Math.min(most, Math.max(-most, v));
const tenth = (v: number) => Math.round(v * 10) / 10 + 0;

/** Room for a sphere at a place: clear of the others, or undefined where there is none near. */
function clearOf(
  others: readonly Ball[],
  x: number,
  y: number,
  least: number,
): { x: number; y: number } | undefined {
  let [px, py] = [clamp(x), clamp(y)];
  // Pushed out of one it may be pushed into another, so it is asked again.
  for (let i = 0; i < 12; i += 1) {
    const near = others.find((o) => Math.hypot(px - o.x, py - o.y) < least - SLACK);
    if (!near) return { x: px, y: py };
    const far = Math.hypot(px - near.x, py - near.y);
    const [ux, uy] = far > 1e-6 ? [(px - near.x) / far, (py - near.y) / far] : [1, 0];
    px = clamp(near.x + ux * (least + 1e-3));
    py = clamp(near.y + uy * (least + 1e-3));
  }
  return undefined;
}

/** The probe where it is asked for, or as near as the metal lets it. */
function probeAt(s: FieldState, x: number, y: number): FieldState["probe"] {
  let [px, py] = [clamp(x), clamp(y)];
  if (s.look === "plates") {
    // It passes round a plate, not through it.
    for (const side of [-1, 1]) {
      const plate = (side * s.gap) / 2;
      if (Math.abs(py) < PLATE / 2 + CLEAR && Math.abs(px - plate) < CLEAR)
        px = plate + (px < plate || (px === plate && side > 0) ? -CLEAR : CLEAR);
    }
    return { x: px, y: py };
  }
  for (let i = 0; i < 6; i += 1) {
    const near = standing(s).find((b) => Math.hypot(px - b.x, py - b.y) < RADIUS + CLEAR - SLACK);
    if (!near) break;
    const far = Math.hypot(px - near.x, py - near.y);
    const [ux, uy] = far > 1e-6 ? [(px - near.x) / far, (py - near.y) / far] : [1, 0];
    px = near.x + ux * (RADIUS + CLEAR);
    py = near.y + uy * (RADIUS + CLEAR);
  }
  return { x: px, y: py };
}

/** Whatever the set-up, the spheres stand clear of each other and the probe of the metal. */
export function settled(s: FieldState): FieldState {
  const balls = [...s.balls] as [Ball, Ball, Ball];
  const least = s.count > 2 ? NEAREST.three : NEAREST.two;
  for (let i = 1; i < s.count; i += 1) {
    const b = balls[i]!;
    const others = balls.slice(0, i);
    const at =
      clearOf(others, b.x, b.y, least) ??
      // A corner is always free: three spheres never fill the paper.
      [
        [EDGE, EDGE],
        [-EDGE, EDGE],
        [EDGE, -EDGE],
      ]
        .map(([x, y]) => ({ x: x!, y: y! }))
        .find((p) => others.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= least))!;
    balls[i] = { ...b, ...at };
  }
  const next = { ...s, balls };
  return { ...next, probe: probeAt(next, s.probe.x, s.probe.y) };
}

export function moved(s: FieldState, what: Movable, x: number, y: number): FieldState {
  if (what === "probe") return { ...s, probe: probeAt(s, tenth(x), tenth(y)) };
  const others = standing(s).filter((_, i) => i !== what);
  const least = s.count > 2 ? NEAREST.three : NEAREST.two;
  const at = clearOf(others, tenth(x), tenth(y), least);
  if (!at) return s;
  const balls = s.balls.map((b, i) => (i === what ? { ...b, ...at } : b)) as [Ball, Ball, Ball];
  const next = { ...s, balls };
  return { ...next, probe: probeAt(next, s.probe.x, s.probe.y) };
}
export const withCharge = (s: FieldState, i: number, q: number): FieldState => ({
  ...s,
  balls: s.balls.map((b, k) => (k === i ? { ...b, q: snap(q, CHARGE) } : b)) as [Ball, Ball, Ball],
});
export const apart = (s: FieldState) =>
  Math.hypot(s.balls[1].x - s.balls[0].x, s.balls[1].y - s.balls[0].y);
/** Spheres A and B moved apart or together, about the middle between them. */
export function withApart(s: FieldState, wanted: number): FieldState {
  const [a, b] = s.balls;
  const now = apart(s);
  const [ux, uy] = [(b.x - a.x) / now, (b.y - a.y) / now];
  const to = Math.max(s.count > 2 ? NEAREST.three : NEAREST.two, wanted);
  const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  // Near an edge the middle gives way, so that both stay on the paper.
  const inside = (m: number, u: number) => clamp(m, Math.max(0, EDGE - (Math.abs(u) * to) / 2));
  const [cx, cy] = [inside(mx, ux), inside(my, uy)];
  return settled({
    ...s,
    balls: [
      { ...a, x: cx - (ux * to) / 2, y: cy - (uy * to) / 2 },
      { ...b, x: cx + (ux * to) / 2, y: cy + (uy * to) / 2 },
      s.balls[2],
    ],
  });
}

// ---------- the field ----------
interface Field {
  readonly at: (x: number, y: number) => FieldAt;
  /** The same, near enough to draw: it is asked for thousands of places. */
  readonly rough: (x: number, y: number) => FieldAt;
  readonly spheres?: Conductors;
  readonly plates?: Plates;
}
const known = new Map<string, Field>();
/** What makes the field: everything but the probe. */
export const fieldKey = (s: FieldState) =>
  s.look === "plates"
    ? `p ${s.gap} ${s.volts}`
    : `s ${standing(s)
        .map((b) => `${b.x.toFixed(3)},${b.y.toFixed(3)},${b.q}`)
        .join(" ")}`;
export function fieldOf(s: FieldState): Field {
  const key = fieldKey(s);
  const had = known.get(key);
  if (had) return had;
  let field: Field;
  if (s.look === "plates") {
    const plates = chargedPlates(PLATE * CM, s.gap * CM, s.volts);
    const few = chargedPlates(PLATE * CM, s.gap * CM, s.volts, 7);
    field = {
      plates,
      at: (x, y) => plateField(plates, x * CM, y * CM),
      rough: (x, y) => plateField(few, x * CM, y * CM),
    };
  } else {
    const spheres = chargedSpheres(
      standing(s).map((b) => ({ x: b.x * CM, y: b.y * CM, q: b.q * NC })),
      RADIUS * CM,
    );
    const at = (x: number, y: number) => pointField(spheres.all, x * CM, y * CM);
    field = { spheres, at, rough: at };
  }
  if (known.size > 30) known.delete(known.keys().next().value!);
  known.set(key, field);
  return field;
}
export const size = (f: FieldAt) => Math.hypot(f.ex, f.ey);

/** What the probe reads: the field, V/m, and the volts. */
export const probed = (s: FieldState): FieldAt => fieldOf(s).at(s.probe.x, s.probe.y);

/** What one sphere would give at the probe as a point charge: kQ ÷ r² and kQ ÷ r. */
export function aloneAt(s: FieldState, i: number): FieldAt & { readonly r: number } {
  const b = s.balls[i]!;
  const [x, y] = [(s.probe.x - b.x) * CM, (s.probe.y - b.y) * CM];
  return { ...pointField([{ x: 0, y: 0, q: b.q * NC }], x, y), r: Math.hypot(x, y) };
}
/** The simple formula's answer at the probe: points added together, or V ÷ d between the plates. */
export function formulaAt(s: FieldState): FieldAt {
  if (s.look === "plates") return { ex: s.volts / (s.gap * CM), ey: 0, v: 0 };
  return pointField(
    standing(s).map((b) => ({ x: b.x * CM, y: b.y * CM, q: b.q * NC })),
    s.probe.x * CM,
    s.probe.y * CM,
  );
}
/** The push of A and B on each other along the line between them, N: positive is apart. */
export function pushOf(s: FieldState): { readonly full: number; readonly formula: number } {
  const [a, b] = s.balls;
  const pair = chargedSpheres(
    [a, b].map((c) => ({ x: c.x * CM, y: c.y * CM, q: c.q * NC })),
    RADIUS * CM,
  );
  const far = apart(s);
  const f = forceOn(pair, 1);
  return {
    full: (f.fx * (b.x - a.x) + f.fy * (b.y - a.y)) / far,
    formula: coulombForce(a.q * NC, b.q * NC, far * CM),
  };
}
/** The push on each sphere from all the others, N. */
export const pushes = (s: FieldState) => {
  const { spheres } = fieldOf(s);
  return spheres ? spheres.spheres.map((_, i) => forceOn(spheres, i)) : [];
};
/** The probe is between the plates, not past their edges. */
export const between = (s: FieldState) =>
  Math.abs(s.probe.x) < s.gap / 2 && Math.abs(s.probe.y) < PLATE / 2;

// ---------- what is drawn on the map ----------
/** Lines from a sphere with the most charge, and from one plate's inner face. */
const LINES = { sphere: 16, plate: 11 };
/** Lines are followed a little past the map, so one that comes back is whole. */
const PAST = REACH * 1.7;
type Spot = readonly [number, number];

/** Where a step meets a plate, if it does. */
function plateBetween(s: FieldState, x: number, y: number, x1: number, y1: number) {
  if (s.look !== "plates") return undefined;
  for (const p of [-s.gap / 2, s.gap / 2]) {
    if ((x - p) * (x1 - p) > 0 || x === x1) continue;
    const at = y + ((y1 - y) * (p - x)) / (x1 - x);
    if (Math.abs(at) <= PLATE / 2) return [p, at] as Spot;
  }
  return undefined;
}

/** Follows the field from a place, with it or against it, until it meets metal or leaves. */
function follow(s: FieldState, from: Spot, way: 1 | -1): { spots: Spot[]; met: boolean } {
  const { rough: at } = fieldOf(s);
  const balls = s.look === "spheres" ? standing(s) : [];
  const spots: Spot[] = [from];
  let [x, y] = from;
  for (let i = 0; i < 420; i += 1) {
    const near = balls.reduce((d, b) => Math.min(d, Math.hypot(x - b.x, y - b.y) - RADIUS), 9);
    // Small steps by the metal, where a line bends most.
    let step = Math.min(0.9, 0.18 + 0.22 * Math.max(0, near));
    const a = at(x, y);
    const na = size(a);
    if (na < 1e-3) break;
    let [hx, hy] = [x, y];
    let b = a;
    // Near a place where the field is nothing a line turns sharply, and is taken in smaller steps.
    for (let k = 0; k < 4; k += 1) {
      [hx, hy] = [x + (way * step * a.ex) / na / 2, y + (way * step * a.ey) / na / 2];
      b = at(hx, hy);
      if (a.ex * b.ex + a.ey * b.ey > 0.97 * na * size(b)) break;
      step /= 2;
    }
    // Half a step may already be past a plate, where the field is the other way.
    const wall = i > 0 ? plateBetween(s, x, y, hx, hy) : undefined;
    if (wall) return { spots: [...spots, wall], met: true };
    const nb = size(b);
    if (nb < 1e-3) break;
    const [x1, y1] = [x + (way * step * b.ex) / nb, y + (way * step * b.ey) / nb];
    if (s.look === "plates") {
      const end = i > 0 ? plateBetween(s, x, y, x1, y1) : undefined;
      if (end) return { spots: [...spots, end], met: true };
    } else {
      const hit = balls.find((c) => Math.hypot(x1 - c.x, y1 - c.y) < RADIUS);
      if (hit) {
        const d = Math.hypot(x1 - hit.x, y1 - hit.y);
        spots.push([hit.x + ((x1 - hit.x) * RADIUS) / d, hit.y + ((y1 - hit.y) * RADIUS) / d]);
        return { spots, met: true };
      }
    }
    [x, y] = [x1, y1];
    spots.push([x, y]);
    if (Math.abs(x) > PAST || Math.abs(y) > PAST) break;
  }
  return { spots, met: false };
}

/** Where lines leave a sphere, evenly by the charge of one sign on its rim. */
function starts(c: Conductors, i: number, sign: 1 | -1): Spot[] {
  const STEPS = 180;
  const b = c.spheres[i]!;
  const share = Array.from({ length: STEPS }, (_, k) =>
    Math.max(0, sign * surfaceCharge(c, i, ((k + 0.5) * 2 * Math.PI) / STEPS)),
  );
  const whole = share.reduce((sum, v) => sum + v, 0);
  // As many for a charge as an even sphere of 10 nC has for its own.
  const most = (10 * NC) / (4 * Math.PI * (RADIUS * CM) ** 2);
  const lines = Math.round((LINES.sphere * whole) / STEPS / most);
  if (lines === 0) return [];
  const out: Spot[] = [];
  let sum = 0;
  let next = whole / lines / 2;
  for (const [k, v] of share.entries()) {
    while (out.length < lines && v > 0 && sum + v >= next) {
      const angle = ((k + (next - sum) / v) * 2 * Math.PI) / STEPS;
      out.push([
        b.x / CM + (RADIUS + 0.02) * Math.cos(angle),
        b.y / CM + (RADIUS + 0.02) * Math.sin(angle),
      ]);
      next += whole / lines;
    }
    sum += v;
  }
  return out;
}

export interface Drawn {
  readonly lines: string;
  readonly heads: readonly { readonly x: number; readonly y: number; readonly angle: number }[];
  readonly levels: string;
}
const f2 = (v: number) => Math.round(v * 100) / 100;
const pathOf = (spots: readonly Spot[]) =>
  spots.map(([x, y], i) => `${i ? "L" : "M"}${f2(x)} ${f2(-y)}`).join("");

/** An arrowhead part of the way along a line, where it can be seen. */
function headOf(spots: readonly Spot[], way: 1 | -1) {
  const seen = spots.findIndex(
    ([x, y], i) => i > 2 && (Math.abs(x) > REACH - 1 || Math.abs(y) > REACH - 1),
  );
  const i = Math.floor((seen < 0 ? spots.length : seen) * (seen < 0 ? 0.5 : 0.62));
  const [a, b] = [spots[Math.max(0, i - 1)]!, spots[Math.max(1, i)]!];
  if (!a || !b || spots.length < 5) return undefined;
  const angle = (Math.atan2(way * (b[1] - a[1]), way * (b[0] - a[0])) * 180) / Math.PI;
  return { x: b[0], y: b[1], angle };
}

export function linesOf(s: FieldState): Pick<Drawn, "lines" | "heads"> {
  const { spheres } = fieldOf(s);
  const all: { spots: Spot[]; way: 1 | -1 }[] = [];
  if (spheres)
    for (const i of spheres.spheres.keys()) {
      for (const from of starts(spheres, i, 1)) all.push({ ...follow(s, from, 1), way: 1 });
      // A line that ends on this sphere and began on another is drawn already.
      for (const from of starts(spheres, i, -1)) {
        const back = follow(s, from, -1);
        if (!back.met) all.push({ ...back, way: -1 });
      }
    }
  else if (s.volts > 0) {
    const left = -s.gap / 2;
    for (let k = 0; k < LINES.plate; k += 1) {
      const y = ((k / (LINES.plate - 1)) * 2 - 1) * (PLATE / 2) * 0.985;
      all.push({ ...follow(s, [left + 0.02, y], 1), way: 1 });
    }
    for (const y of [-0.94, -0.7, 0.7, 0.94])
      all.push({ ...follow(s, [left - 0.02, (y * PLATE) / 2], 1), way: 1 });
    for (const y of [-0.94, -0.7, 0.7, 0.94]) {
      const back = follow(s, [-left + 0.02, (y * PLATE) / 2], -1);
      if (!back.met) all.push({ ...back, way: -1 });
    }
  }
  return {
    lines: all.map((l) => pathOf(l.spots)).join(""),
    heads: all.flatMap((l) => headOf(l.spots, l.way) ?? []),
  };
}

/** The volts over the map, on a square grid; inside a sphere, the sphere's own. */
const CELLS = 80;
const grids = new Map<string, Float64Array>();
function gridOf(s: FieldState): Float64Array {
  const key = fieldKey(s);
  const had = grids.get(key);
  if (had) return had;
  const { rough: at } = fieldOf(s);
  const balls = s.look === "spheres" ? standing(s) : [];
  const own = balls.map((b) => at(b.x + RADIUS, b.y).v);
  const grid = new Float64Array((CELLS + 1) ** 2);
  // The plates' lower half is their upper half again.
  const rows = s.look === "plates" ? CELLS / 2 : CELLS;
  for (let j = 0; j <= rows; j += 1)
    for (let i = 0; i <= CELLS; i += 1) {
      const [x, y] = [-REACH + (2 * REACH * i) / CELLS, -REACH + (2 * REACH * j) / CELLS];
      const inside = balls.findIndex((b) => Math.hypot(x - b.x, y - b.y) < RADIUS);
      grid[j * (CELLS + 1) + i] = inside >= 0 ? own[inside]! : at(x, y).v;
    }
  for (let j = rows + 1; j <= CELLS; j += 1)
    for (let i = 0; i <= CELLS; i += 1)
      grid[j * (CELLS + 1) + i] = grid[(CELLS - j) * (CELLS + 1) + i]!;
  if (grids.size > 4) grids.delete(grids.keys().next().value!);
  grids.set(key, grid);
  return grid;
}
/** Every place on the map with these volts (marching squares). */
export function levelOf(s: FieldState, volts: number): string {
  const grid = gridOf(s);
  const cell = (2 * REACH) / CELLS;
  let out = "";
  for (let j = 0; j < CELLS; j += 1)
    for (let i = 0; i < CELLS; i += 1) {
      const row = j * (CELLS + 1) + i;
      const [a, b, c, d] = [
        grid[row]! - volts,
        grid[row + 1]! - volts,
        grid[row + CELLS + 2]! - volts,
        grid[row + CELLS + 1]! - volts,
      ];
      if (a > 0 === b > 0 && b > 0 === c > 0 && c > 0 === d > 0) continue;
      const [x, y] = [-REACH + i * cell, -REACH + j * cell];
      const cut: Spot[] = [];
      if (a > 0 !== b > 0) cut.push([x + (cell * a) / (a - b), y]);
      if (b > 0 !== c > 0) cut.push([x + cell, y + (cell * b) / (b - c)]);
      if (c > 0 !== d > 0) cut.push([x + (cell * d) / (d - c), y + cell]);
      if (d > 0 !== a > 0) cut.push([x, y + (cell * a) / (a - d)]);
      for (let k = 0; k + 1 < cut.length; k += 2) out += pathOf([cut[k]!, cut[k + 1]!]);
    }
  return out;
}
export const levelVolts = (s: FieldState): readonly number[] =>
  s.look === "plates"
    ? s.volts > 0
      ? Array.from({ length: 9 }, (_, i) => ((i - 4) * s.volts) / 10)
      : []
    : standing(s).some((b) => b.q !== 0)
      ? [200, 400, 800, 1600, 3200].flatMap((v) => [v, -v])
      : [];

/** A + or a − round each sphere, or down each plate, more where there is more charge. */
export function chargeMarks(s: FieldState) {
  const { spheres, plates } = fieldOf(s);
  const marks: { x: number; y: number; plus: boolean }[] = [];
  if (spheres)
    for (const [i, b] of standing(s).entries())
      for (const sign of [1, -1] as const)
        for (const [x, y] of starts(spheres, i, sign)) {
          // Just inside the rim.
          const k = (RADIUS - 0.42) / (RADIUS + 0.02);
          marks.push({ x: b.x + (x - b.x) * k, y: b.y + (y - b.y) * k, plus: sign > 0 });
        }
  else if (plates && s.volts > 0) {
    // One for each equal share of a plate's charge, over a gap's worth of the even field.
    const total = plates.strips.reduce((sum, p) => sum + p.sigma * (p.y1 - p.y0), 0);
    const n = Math.max(2, Math.round((total / 2.2e-9) * 1));
    let sum = 0;
    let next = total / n / 2;
    for (const p of plates.strips) {
      const own = p.sigma * (p.y1 - p.y0);
      while (sum + own >= next && next < total) {
        const y = (p.y0 + ((next - sum) / own) * (p.y1 - p.y0)) / CM;
        marks.push({ x: -s.gap / 2 - 0.6, y, plus: true }, { x: s.gap / 2 + 0.6, y, plus: false });
        next += total / n;
      }
      sum += own;
    }
  }
  return marks;
}

/** The longest arrow, cm, and the field it stands for until something is stronger, V/m. */
const LONGEST = 6;
const STRONG = 12_000;
/** The arrows at the probe, to one scale. */
export function arrowsAt(s: FieldState) {
  const whole = probed(s);
  const parts = s.look === "spheres" ? standing(s).map((_, i) => aloneAt(s, i)) : [];
  const most = Math.max(STRONG, size(whole), ...parts.map(size));
  const to = (f: FieldAt) => ({ x: (f.ex / most) * LONGEST, y: (f.ey / most) * LONGEST });
  return { whole: to(whole), parts: parts.map(to) };
}
/** The push on each sphere as an arrow, to one scale; none on one that stands alone. */
export function pushArrows(s: FieldState) {
  if (s.look === "plates" || s.count < 2) return [];
  const all = pushes(s);
  const most = Math.max(5e-5, ...all.map((f) => Math.hypot(f.fx, f.fy)));
  return all.map((f) => ({ x: (f.fx / most) * LONGEST, y: (f.fy / most) * LONGEST }));
}

// ---------- the graphs ----------
/** Along the row the probe is in: the field's strength, kV/m, and the volts, kV. */
export function alongRow(s: FieldState): { x: number; e: number; v: number }[] {
  const { at } = fieldOf(s);
  const balls = s.look === "spheres" ? standing(s) : [];
  const { y } = s.probe;
  const xs = Array.from({ length: 161 }, (_, i) => -EDGE + (2 * EDGE * i) / 160);
  // Both sides of every surface the row crosses, where the field jumps.
  for (const b of balls) {
    const half2 = RADIUS ** 2 - (y - b.y) ** 2;
    if (half2 > 0)
      for (const w of [-1, 1])
        xs.push(b.x + w * (Math.sqrt(half2) + 1e-4), b.x + w * (Math.sqrt(half2) - 1e-4));
  }
  // On a plate's own line the field turns round: it is asked for on either side.
  const plates = s.look === "plates" ? [-s.gap / 2, s.gap / 2] : [];
  for (const p of plates) xs.push(p - 0.01, p + 0.01);
  return [...new Set([...xs, s.probe.x])]
    .filter((x) => Math.abs(x) <= EDGE && plates.every((p) => Math.abs(x - p) > 0.009))
    .sort((a, b) => a - b)
    .map((x) => {
      const inside = balls.find((b) => Math.hypot(x - b.x, y - b.y) < RADIUS);
      // Inside the metal there is no field, and the volts are its surface's.
      if (inside) return { x, e: 0, v: at(inside.x + RADIUS, inside.y).v / 1e3 };
      const f = at(x, y);
      return { x, e: size(f) / 1e3, v: f.v / 1e3 };
    });
}

// ---------- numbers as they are read ----------
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)));
  return v.toFixed(Math.min(6, Math.max(0, places))).replace("-", "−");
}
/** A meter's: nothing below a thousandth of its largest reading. */
export const strengthText = (e: number) => `${e < 5 ? "0" : significant(e / 1e3)} kV/m`;
export const voltsText = (v: number) =>
  `${Math.abs(v) < 0.5 ? "0" : v.toFixed(0).replace("-", "−")} V`;
export const forceText = (n: number) =>
  `${Math.abs(n) < 5e-10 ? "0" : significant(Math.abs(n) * 1e6)} µN`;

// ---------- set-ups with a name ----------
const pair = (q1: number, q2: number): Partial<FieldState> => ({
  look: "spheres",
  count: 2,
  balls: [
    { x: -6, y: 0, q: q1 },
    { x: 6, y: 0, q: q2 },
    { x: 0, y: 9, q: 5 },
  ],
  // Off to one side, away from every special place.
  probe: { x: 3, y: 5 },
});
export const CASES = {
  plus: { look: "spheres", count: 1, balls: INITIAL.balls, probe: { x: 6, y: 0 } },
  minus: {
    look: "spheres",
    count: 1,
    balls: [{ x: 0, y: 0, q: -5 }, INITIAL.balls[1], INITIAL.balls[2]],
    probe: { x: 6, y: 0 },
  },
  opposite: pair(5, -5),
  alike: pair(5, 5),
  unequal: pair(8, 2),
  three: {
    ...pair(5, -5),
    count: 3,
    balls: [
      { x: -7, y: -4, q: 5 },
      { x: 7, y: -4, q: -5 },
      { x: 0, y: 8, q: 5 },
    ],
    probe: { x: 0, y: 0 },
  },
} as const satisfies Record<string, Partial<FieldState>>;
export type Case = keyof typeof CASES;
export const CASE_IDS = Object.keys(CASES) as Case[];
/** What kind of arrangement it is, wherever the spheres stand. */
export function caseOf(s: FieldState): Case | undefined {
  if (s.look === "plates") return undefined;
  const [a, b] = s.balls;
  if (s.count === 1) return a.q > 0 ? "plus" : a.q < 0 ? "minus" : undefined;
  if (s.count === 3) return "three";
  if (a.q * b.q === 0) return undefined;
  if (Math.abs(a.q) !== Math.abs(b.q)) return "unequal";
  return a.q * b.q > 0 ? "alike" : "opposite";
}
