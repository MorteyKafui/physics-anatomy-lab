/**
 * What is drawn over the water to explain it: quiet lines and the two ways to the cork, rays with their
 * angles, and the ruler that goes along with the crests. Every place is the model's (@pa/physics).
 */
import { bendAtEdge, waterWave, wallAt, type WaterPlace, type Tank } from "@pa/physics";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { RIPPLE_LAYOUT as L } from "./art";
import { wavesOf } from "./water";

const P = L.P as unknown as Projection;
const Z = L.water.z;
/** A place in the tank, m, on the drawing: on the water, or `up` mm above it. */
export const onWater = ([x, y]: WaterPlace, up = 0): Flat => iso([-y * 1000, -x * 1000, Z + up], P);
export const n1 = (v: number) => v.toFixed(1);
export const SIDES = { x: L.water.u / 1000, y: L.water.x / 1000 } as const;

export interface LineWords {
  /** "9.5 waves". */
  readonly waves: (count: string) => string;
  /** "5 waves: 11.7 cm". */
  readonly measured: (count: number, cm: string) => string;
}

const step = ([x, y]: WaterPlace, way: number, by: number): WaterPlace => [
  x + by * Math.cos(way),
  y + by * Math.sin(way),
];
const line = (cls: string, ...at: WaterPlace[]) =>
  `<path class="${cls}" d="${pathOf(at.map((p) => onWater(p)))}"/>`;
const text = (p: WaterPlace, words: string, more = "") => {
  const [x, y] = onWater(p);
  return `<text class="rk-value" x="${n1(x)}" y="${n1(y + 4)}"${more}>${words}</text>`;
};
/** A ray with its arrow head at the middle, so its end can lie on something. */
function ray(from: WaterPlace, to: WaterPlace) {
  const way = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const tip = step(from, way, long * 0.55 + 0.004);
  const wing = (turn: number) => onWater(step(tip, way + turn, 0.009));
  return (
    line("rk-ray", from, to) +
    `<path class="rk-head" d="${pathOf([onWater(tip), wing(2.7), wing(-2.7)], true)}"/>`
  );
}
/** An angle between two ways out of a place, with its size. */
function angle(at: WaterPlace, one: number, two: number, words: string, far = 0.035) {
  if (Math.abs(two - one) < 0.03) return "";
  const arc = Array.from({ length: 13 }, (_, i) =>
    onWater(step(at, one + ((two - one) * i) / 12, far)),
  );
  return (
    `<path class="rk-angle" d="${pathOf(arc)}"/>` +
    text(step(at, (one + two) / 2, far + 0.014), words)
  );
}
const degrees = (radians: number) => `${Math.abs((radians * 180) / Math.PI).toFixed(0)}°`;

/** Where two makers half a wave out of step meet: hyperbolas, all the way across. */
function quiet(one: WaterPlace, two: WaterPlace, length: number) {
  const half = Math.hypot(one[0] - two[0], one[1] - two[1]) / 2;
  const x0 = one[0];
  const middle = (one[1] + two[1]) / 2;
  let out = "";
  for (let extra = length / 2; extra < 2 * half; extra += length) {
    const a = extra / 2;
    const b = Math.sqrt(half * half - a * a);
    for (const side of [1, -1]) {
      const points: WaterPlace[] = [];
      for (let x = 0; x <= 2 * SIDES.x; x += 0.004)
        points.push([x0 + x, middle + side * a * Math.sqrt(1 + (x / b) ** 2)]);
      out += line("rk-quiet", ...points);
    }
  }
  return out;
}
/** The two ways to the cork, each as long as so many waves. */
function ways(
  from: readonly [WaterPlace, WaterPlace],
  to: WaterPlace,
  length: number,
  words: LineWords,
) {
  return from
    .map((p) => {
      const far = Math.hypot(to[0] - p[0], to[1] - p[1]);
      const at: WaterPlace = [p[0] + (to[0] - p[0]) * 0.42, p[1] + (to[1] - p[1]) * 0.42];
      return (
        line("rk-way", p, to) + text(at, words.waves((far / length).toFixed(1)), " data-way=''")
      );
    })
    .join("");
}

export function raysOf(tank: Tank, cork: WaterPlace, words: LineWords): string {
  const wave = waterWave(tank.frequency, tank.depth);
  const { from, thing } = tank;
  const start = (y: number): WaterPlace => (from.kind === "bar" ? [from.x, y] : from.at[0]!);
  if (!thing) {
    if (from.kind === "bar")
      return [-0.07, 0, 0.07].map((y) => ray([from.x, y], [SIDES.x - 0.01, y])).join("");
    if (from.at.length === 1)
      return Array.from({ length: 7 }, (_, i) =>
        ray(from.at[0]!, step(from.at[0]!, ((i - 3) * Math.PI) / 7, 0.13)),
      ).join("");
    const [one, two] = from.at as unknown as [WaterPlace, WaterPlace];
    return quiet(one, two, wave.length) + ways([one, two], cork, wave.length, words);
  }
  if (thing.kind === "barrier") {
    const middles = thing.gaps.map((g): WaterPlace => [thing.x, (g.from + g.to) / 2]);
    const [one, two] = middles;
    if (two)
      return (
        quiet(one!, two, wave.length) +
        (cork[0] > thing.x ? ways([one!, two], cork, wave.length, words) : "")
      );
    const wide = thing.gaps[0]!.to - thing.gaps[0]!.from;
    const sine = wave.length / wide;
    if (sine >= 1)
      return [-1.1, -0.55, 0, 0.55, 1.1].map((a) => ray(one!, step(one!, a, 0.12))).join("");
    // The first quiet ways out: one side of the gap is a whole wave further off than the other.
    const a = Math.asin(sine);
    return (
      [-a, a].map((w) => line("rk-quiet", one!, step(one!, w, 0.3))).join("") +
      line("rk-normal", one!, step(one!, 0, 0.12)) +
      // On the cork's side: the ruler's words are on the other.
      angle(one!, 0, cork[1] < 0 ? -a : a, degrees(a), 0.07)
    );
  }
  if (thing.kind === "wall") {
    const places = thing.bend === 0 ? [0] : [-0.8, -0.4, 0, 0.4, 0.8];
    let out = "";
    for (const p of places) {
      const { at, faces } = wallAt(thing, p);
      const off = Math.atan2(faces[1], faces[0]);
      const source = start(at[1]);
      const came = Math.atan2(source[1] - at[1], source[0] - at[0]);
      const between = Math.atan2(Math.sin(off - came), Math.cos(off - came));
      out += ray(source, at) + ray(at, step(at, off + between, thing.bend === 0 ? 0.13 : 0.15));
      if (thing.bend === 0)
        out +=
          line("rk-normal", at, step(at, off, 0.1)) +
          angle(at, off - between, off, degrees(between), 0.045) +
          angle(at, off, off + between, degrees(between), 0.045);
    }
    return out;
  }
  const bent = bendAtEdge(wave, waterWave(tank.frequency, thing.depth), thing.angle);
  const at = thing.through;
  // The normal, on into the shallow part, and back.
  const on = thing.angle;
  const goes = on - bent.out;
  return (
    line("rk-normal", step(at, on + Math.PI, 0.09), step(at, on, 0.13)) +
    ray(start(at[1]), at) +
    ray(at, step(at, goes, 0.15)) +
    angle(at, Math.PI, Math.PI + on, degrees(bent.in), 0.05) +
    angle(at, goes, on, degrees(bent.out), 0.08)
  );
}

/** A straight way through the water along which crests are measured. */
interface Along {
  readonly from: WaterPlace;
  readonly way: number;
  readonly long: number;
}
function alongOf(tank: Tank): Along[] {
  const { from, thing } = tank;
  const right = SIDES.x - 0.004;
  // Two dippers' rings go the same way only some way out: nearer, their crests are further apart.
  const clear =
    from.kind === "bar"
      ? 0.006
      : from.at.length < 2
        ? 0.012
        : Math.min(0.17, Math.max(0.12, 1.5 * Math.abs(from.at[0]![1] - from.at[1]![1])));
  const x0 = (from.kind === "bar" ? from.x : from.at[0]![0]) + clear;
  if (!thing) {
    const y = from.kind === "bar" ? -0.06 : from.at.length === 1 ? from.at[0]![1] : 0;
    return [{ from: [x0, y], way: 0, long: right - x0 }];
  }
  if (thing.kind === "barrier") {
    const ys = thing.gaps.map((g) => (g.from + g.to) / 2);
    const y = ys.reduce((a, b) => a + b, 0) / ys.length;
    const x =
      thing.x + (ys.length > 1 ? Math.min(0.1, Math.max(0.05, 1.5 * (ys[1]! - ys[0]!))) : 0.015);
    return [{ from: [x, y], way: 0, long: right - x }];
  }
  // Clear of the wall, where the waves have met nothing.
  if (thing.kind === "wall") return [{ from: [x0, -0.105], way: 0, long: right - x0 }];
  const wave = waterWave(tank.frequency, tank.depth);
  const { out } = bendAtEdge(wave, waterWave(tank.frequency, thing.depth), thing.angle);
  const y = 0.075;
  const edge = thing.through[0] - (y - thing.through[1]) * Math.tan(thing.angle);
  const way = thing.angle - out;
  const at: WaterPlace = [
    thing.through[0] + 0.004,
    thing.through[1] - 0.05 * Math.cos(thing.angle),
  ];
  const past: WaterPlace = [at[0] + 0.05 * Math.sin(thing.angle), at[1]];
  return [
    { from: [x0, y], way: 0, long: edge - x0 },
    { from: past, way, long: (right - past[0]) / Math.cos(way) },
  ];
}

/** The most waves measured together: as in a laboratory, five give a better answer than one. */
const MOST = 5;
export interface Ruler {
  readonly count: number;
  /** Crest to crest over them all, m. */
  readonly far: number;
  /** The way along it, and where the first and last crest are at a moment of the wave (ωt). */
  readonly way: number;
  readonly ends: (phase: number) => readonly [WaterPlace, WaterPlace];
  readonly middle: WaterPlace;
}
/** Finds the crests on the water itself: where the wave's own phase is the moment's. */
export function rulersOf(tank: Tank): Ruler[] {
  const { at } = wavesOf(tank);
  const out = new Float64Array(2);
  return alongOf(tank).flatMap(({ from, way, long }) => {
    if (long < 0.01) return [];
    const count = Math.ceil(long / 0.0005);
    const phases = new Float64Array(count + 1);
    for (let i = 0; i <= count; i++) {
      const [x, y] = step(from, way, (long * i) / count);
      at(x, y, out);
      const now = Math.atan2(out[1]!, out[0]!);
      const was = i ? phases[i - 1]! : now;
      phases[i] = was + Math.atan2(Math.sin(now - was), Math.cos(now - was));
    }
    const turns = (phases[count]! - phases[0]!) / (2 * Math.PI);
    const waves = Math.min(MOST, Math.floor(turns) - 1);
    if (waves < 1) return [];
    const where = (phase: number) => {
      let [low, high] = [0, count];
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (phases[mid]! < phase) low = mid;
        else high = mid;
      }
      const f = (phase - phases[low]!) / (phases[high]! - phases[low]! || 1);
      return (long * (low + Math.min(1, Math.max(0, f)))) / count;
    };
    const first = (phase: number) => {
      const turn = 2 * Math.PI;
      return phase + turn * Math.ceil((phases[0]! - phase) / turn);
    };
    const start = first(0);
    const [a, b] = [where(start), where(start + 2 * Math.PI * waves)];
    return [
      {
        count: waves,
        far: b - a,
        way,
        ends: (phase: number) => {
          const one = first(phase);
          return [
            step(from, way, where(one)),
            step(from, way, where(one + 2 * Math.PI * waves)),
          ] as const;
        },
        middle: step(from, way, (a + b) / 2),
      },
    ];
  });
}
/** The ruler's bracket between two crests. */
export function bracket({ way, ends }: Ruler, phase: number): string {
  const [a, b] = ends(phase);
  const tick = (p: WaterPlace) =>
    pathOf([
      onWater(step(p, way + Math.PI / 2, 0.008)),
      onWater(step(p, way - Math.PI / 2, 0.008)),
    ]);
  return pathOf([onWater(a), onWater(b)]) + tick(a) + tick(b);
}
