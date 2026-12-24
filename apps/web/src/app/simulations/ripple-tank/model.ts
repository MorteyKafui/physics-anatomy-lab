/**
 * The ripple tank's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and
 * what it gives. There are four things to look at, each with its own controls: waves that meet, that
 * bounce off a wall, that bend into shallow water, and that spread through a gap. Kept apart from React so
 * it is tested on its own.
 */
import { MAKERS, SIDES, wavesOf } from "@pa/apparatus/ripple-tank";
import {
  bendAtEdge,
  waterWave,
  type Bending,
  type Tank,
  type WaterPlace,
  type WaterWave,
} from "@pa/physics";

import type { NumberSpec } from "../_screen/logic";

export const LOOKS = ["meet", "bounce", "bend", "spread"] as const;
export type Look = (typeof LOOKS)[number];
export type Source = "bar" | "one" | "two";
export type Shape = "flat" | "hollow" | "bulging";

export interface RippleState {
  readonly look: Look;
  /** How many times a second the motor shakes the water, Hz, and how deep the water is, mm. */
  readonly frequency: number;
  readonly depth: number;
  /** What makes the waves in clear water, and what sends them at a wall or a barrier. */
  readonly source: Source;
  readonly sent: "bar" | "one";
  /** From dipper to dipper, cm. */
  readonly apart: number;
  /** The wall: its shape, how far it is turned from facing the waves, degrees, and its radius, cm. */
  readonly wall: Shape;
  readonly turn: number;
  readonly radius: number;
  /** The glass: the water over it, mm, and how far its edge is turned, degrees. */
  readonly over: number;
  readonly slant: number;
  /** The barrier: how many gaps, how wide, and from middle to middle, cm. */
  readonly gaps: 1 | 2;
  readonly width: number;
  readonly between: number;
  /** The cork: along the rule, and to the side of the tank's middle line, cm. */
  readonly along: number;
  readonly side: number;
  readonly on: boolean;
  /** Its speed is being worked out (ADR 0071). */
  readonly trap?: boolean;
}

const spec = (min: number, max: number, step: number, coarse: number): NumberSpec => ({
  min,
  max,
  step,
  decimals: step < 1 ? 1 : 0,
  fine: step,
  coarse,
});
/** A school's motor and its speed box. */
export const FREQUENCY = spec(5, 20, 0.5, 5);
export const DEPTH = spec(3, 12, 0.5, 2);
export const APART = spec(2, 12, 0.5, 2);
export const TURN = spec(0, 60, 1, 10);
export const SLANT = spec(0, 60, 1, 10);
export const RADIUS = spec(10, 30, 1, 5);
export const OVER = spec(1, 8, 0.5, 2);
export const WIDTH = spec(0.5, 8, 0.5, 2);
export const BETWEEN = spec(3, 12, 0.5, 2);
export const ALONG = spec(4, 35, 0.1, 5);
export const SIDE = spec(-11, 11, 0.1, 2);

/** Where things stand, m from the tank's middle: the wall's middle, the barrier, and the glass's edge. */
const [WALL_AT, WALL_HALF, BARRIER_AT] = [0.08, 0.07, -0.03];
/** The rule starts at the water's left-hand end. */
const START = SIDES.x * 100;

export const INITIAL: RippleState = {
  look: "meet",
  frequency: 10,
  depth: 8,
  source: "two",
  sent: "bar",
  apart: 6,
  wall: "flat",
  turn: 20,
  radius: 16,
  over: 3,
  slant: 30,
  gaps: 1,
  width: 4,
  between: 6,
  along: 26,
  side: 0,
  on: true,
};
/** Each look opens away from what there is to find in it. */
export const initialOf = (look: Look): RippleState => ({ ...INITIAL, look, ...CORK[look] });
/** Where the cork waits in each: in clear water, on no answer. */
const CORK: Record<Look, { along: number; side: number }> = {
  meet: { along: INITIAL.along, side: INITIAL.side },
  bounce: { along: 14, side: 6 },
  bend: { along: 28, side: -5 },
  spread: { along: 26, side: -3 },
};

export const corkAt = (s: RippleState): WaterPlace => [(s.along - START) / 100, s.side / 100];
/** The rule's reading for a place, cm, and its distance to the side. */
export const readAt = ([x, y]: WaterPlace) => ({ along: x * 100 + START, side: y * 100 });
/** What makes the waves in this look: the glass is only met by the bar's. */
export const makerOf = (s: RippleState): Source =>
  s.look === "meet" ? s.source : s.look === "bend" ? "bar" : s.sent;
/** The barrier's two gaps never run into one another. */
export const betweenOf = (s: RippleState) => Math.max(s.between, s.width + 1);
/** The glass takes room from the water, and never gives it any. */
export const overOf = (s: RippleState) => Math.min(s.over, s.depth);

const dippers = (s: RippleState): readonly WaterPlace[] => {
  if (makerOf(s) === "one") return [[MAKERS.dippers, 0]];
  const half = s.apart / 200;
  return [
    [MAKERS.dippers, half],
    [MAKERS.dippers, -half],
  ];
};

/** The set-up as the figure and the model take it, in SI units. */
export function tankOf(s: RippleState): Tank {
  const maker = makerOf(s);
  const tank: Tank = {
    frequency: s.frequency,
    depth: s.depth / 1000,
    from: maker === "bar" ? { kind: "bar", x: MAKERS.bar } : { kind: "dippers", at: dippers(s) },
  };
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  if (s.look === "bounce")
    return {
      ...tank,
      thing: {
        kind: "wall",
        middle: [WALL_AT, 0],
        half: WALL_HALF,
        faces: Math.PI - radians(s.turn),
        bend: s.wall === "flat" ? 0 : (s.wall === "hollow" ? 100 : -100) / s.radius,
      },
    };
  if (s.look === "bend")
    return {
      ...tank,
      thing: {
        kind: "shallow",
        depth: overOf(s) / 1000,
        through: [0, 0],
        angle: radians(s.slant),
      },
    };
  if (s.look === "spread") {
    const [half, off] = [s.width / 200, s.gaps === 2 ? betweenOf(s) / 200 : 0];
    return {
      ...tank,
      thing: {
        kind: "barrier",
        x: BARRIER_AT,
        gaps: (off ? [off, -off] : [0]).map((y) => ({ from: y - half, to: y + half })),
      },
    };
  }
  return tank;
}

export const waveOf = (s: RippleState): WaterWave => waterWave(s.frequency, s.depth / 1000);
export const bendingOf = (s: RippleState): Bending =>
  bendAtEdge(waveOf(s), waterWave(s.frequency, overOf(s) / 1000), (s.slant * Math.PI) / 180);

const out = new Float64Array(2);
const heightAt = (tank: Tank, [x, y]: WaterPlace) => {
  wavesOf(tank).at(x, y, out);
  return Math.hypot(out[0]!, out[1]!);
};
/**
 * How far the water rises at a place, against what it would with nothing to meet: one dipper's waves
 * alone, or the bar's or the dipper's with no wall and no barrier.
 */
export function levelAt(s: RippleState, place: WaterPlace): number {
  if (!s.on) return 0;
  const { thing, ...clear } = tankOf(s);
  const whole = heightAt(thing ? { ...clear, thing } : clear, place);
  if (clear.from.kind === "bar" || clear.from.at.length === 1)
    return whole / heightAt(clear, place);
  const alone = clear.from.at.map((at) =>
    heightAt({ ...clear, from: { kind: "dippers", at: [at] } }, place),
  );
  return (2 * whole) / (alone[0]! + alone[1]!);
}

/** The two places a wave can come to the cork from: the dippers, or the middles of two gaps. */
export function pairOf(s: RippleState): readonly [WaterPlace, WaterPlace] | undefined {
  if (s.look === "meet" && s.source === "two") {
    const [a, b] = dippers(s);
    return [a!, b!];
  }
  if (s.look !== "spread" || s.gaps !== 2) return undefined;
  const off = betweenOf(s) / 200;
  return [
    [BARRIER_AT, off],
    [BARRIER_AT, -off],
  ];
}

export interface RippleReadings {
  readonly wave: WaterWave;
  /** The cork's bobbing against that of `levelAt`. */
  readonly level: number;
  /** The two ways to the cork, cm, and how much longer one is, in waves; with two places only. */
  readonly ways?: readonly [number, number];
  readonly waves?: number;
  /** Quiet lines, on both sides together. */
  readonly quiet?: number;
}
export function readingsOf(s: RippleState): RippleReadings {
  const wave = waveOf(s);
  const cork = corkAt(s);
  const level = levelAt(s, cork);
  const pair = pairOf(s);
  if (!pair) return { wave, level };
  const ways = pair.map((p) => Math.hypot(cork[0] - p[0], cork[1] - p[1]) * 100) as [
    number,
    number,
  ];
  const far = Math.abs(pair[0][1] - pair[1][1]);
  return {
    wave,
    level,
    ways,
    waves: Math.abs(ways[0] - ways[1]) / (wave.length * 100),
    quiet: 2 * Math.floor(far / wave.length + 0.5),
  };
}
/** Past the barrier, where the waves of its gaps are. */
export const pastBarrier = (s: RippleState) => corkAt(s)[0] > BARRIER_AT + 0.005;

/** From the gap's middle to the first quiet way out, degrees; none where the gap is no wider than a wave. */
export function edgeOf(s: RippleState): number | undefined {
  const sine = (waveOf(s).length * 100) / s.width;
  return sine < 1 ? (Math.asin(sine) * 180) / Math.PI : undefined;
}
/** Where a hollow wall gathers straight waves: half its radius away, cm. */
export const focusOf = (s: RippleState) => s.radius / 2;

/** The bobbing across the tank at the cork's place along it: cm to the side against a share. */
export function acrossCurve(s: RippleState): [number, number][] {
  const [x] = corkAt(s);
  return Array.from({ length: 89 }, (_, i) => {
    const side = SIDE.min + i * 0.25;
    return [side, levelAt(s, [x, side / 100])];
  });
}
/** The bobbing along the tank at the cork's place across it: the rule against a share. */
export function alongCurve(s: RippleState): [number, number][] {
  const [, y] = corkAt(s);
  return Array.from({ length: 156 }, (_, i) => {
    const along = ALONG.min + i * 0.2;
    return [along, levelAt(s, [(along - START) / 100, y])];
  });
}
/** Speed against frequency at the water's depth: Hz against cm/s. */
export const speedCurve = (s: RippleState): [number, number][] =>
  Array.from({ length: 77 }, (_, i) => {
    const f = 1 + i * 0.25;
    return [f, waterWave(f, s.depth / 1000).speed * 100];
  });
/** Speed against depth at the motor's frequency: mm against cm/s. */
export const depthCurve = (s: RippleState): [number, number][] =>
  Array.from({ length: 47 }, (_, i) => {
    const mm = 0.5 + i * 0.25;
    return [mm, waterWave(s.frequency, mm / 1000).speed * 100];
  });
/** The angle after the edge against the angle before it, both in degrees. */
export const bendCurve = (s: RippleState): [number, number][] =>
  Array.from({ length: 31 }, (_, i) => [
    2 * i,
    (bendingOf({ ...s, slant: 2 * i }).out * 180) / Math.PI,
  ]);
/** The first quiet way out against the gap's width: cm against degrees; 90 where there is none. */
export const edgeCurve = (s: RippleState): [number, number][] =>
  Array.from({ length: 151 }, (_, i) => {
    const width = 0.5 + i * 0.05;
    return [width, edgeOf({ ...s, width }) ?? 90];
  });

const near = (waves: number, half: 0 | 0.5) => {
  const from = (waves + half) % 1;
  return Math.min(from, 1 - from) < 0.08;
};
/** The cork hardly moves, and it is the two waves that cancel. */
export const isQuiet = (s: RippleState) => {
  const r = readingsOf(s);
  if (!s.on || r.waves === undefined) return false;
  if (s.look === "spread" && !pastBarrier(s)) return false;
  return near(r.waves, 0.5) && (s.look === "spread" || r.level < 0.25);
};
/** The two add up, away from the middle, where neither has come further. */
export const isLoud = (s: RippleState) => {
  const r = readingsOf(s);
  return Boolean(
    s.on && r.waves !== undefined && r.waves > 0.9 && near(r.waves, 0) && r.level > 1.7,
  );
};
