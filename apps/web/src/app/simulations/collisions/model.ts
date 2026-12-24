/**
 * The gliders' numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and
 * what it gives. Kept apart from React so it is tested on its own.
 */
import { COLLISION_SETUP, type Bumper } from "@pa/apparatus/collisions";
import {
  apartRun,
  bumpPush,
  centreOfMass,
  gliderRun,
  momentum,
  movingEnergy,
  placeById,
  springPush,
  type GliderRun,
  type Push,
} from "@pa/physics";

export interface CollisionState {
  /** Masses, g. */
  readonly left: number;
  readonly right: number;
  /** Speeds they are let go with, m/s; to the right is positive. */
  readonly leftSpeed: number;
  readonly rightSpeed: number;
  /** What they meet with; or tied together at rest, to be pushed apart. */
  readonly bumper: Bumper;
  /** The right one's mass is not said (a puzzle's). */
  readonly boxed?: boolean;
}

/** A glider alone is 200 g; steel is added 100 g at a time. */
export const MASS = { min: 200, max: 600, step: 100, decimals: 0, fine: 100, coarse: 100 } as const;
export const LEFT_SPEED = {
  min: 0.2,
  max: 1,
  step: 0.05,
  decimals: 2,
  fine: 0.05,
  coarse: 0.2,
} as const;
export const RIGHT_SPEED = { ...LEFT_SPEED, min: -1 } as const;
/** The share of the speed they close at that each bumper gives back. */
export const GIVES_BACK: Readonly<Record<Bumper, number>> = {
  spring: 0.97,
  rubber: 0.5,
  velcro: 0,
  // Nothing closes on it, so there is nothing to give back.
  thread: 0,
};
/**
 * How stiff each is, N/m. Our own estimates: a hoop of spring steel, a block of rubber, a pad of
 * velcro, and a soft coil held squeezed by a thread.
 */
export const STIFF: Readonly<Record<Bumper, number>> = {
  spring: 2000,
  rubber: 20_000,
  velcro: 8000,
  thread: 300,
};
/** What the squeezed coil holds, J, and how long the thread takes to burn, s. */
export const COILED = 0.03;
export const BURN = 0.5;
/** The air's drag on one glider, N for each m/s. */
export const DRAG = 0.004;
export const G = placeById("earth").g;

export const INITIAL: CollisionState = {
  left: 400,
  right: 200,
  leftSpeed: 0.4,
  rightSpeed: 0,
  bumper: "spring",
};

/** The speeds they are let go with: none, tied together. */
export const letGo = (s: CollisionState): readonly [number, number] =>
  s.bumper === "thread" ? [0, 0] : [s.leftSpeed, s.rightSpeed];
export const massesOf = (s: CollisionState) => [s.left / 1000, s.right / 1000] as const;

/** The run on a track that drops `tilt` metres for each metre to the right. */
export function runOn(s: CollisionState, tilt: number, drag = DRAG): GliderRun {
  const { long, glider, places, tied } = COLLISION_SETUP;
  const track = { from: glider / 2, to: long - glider / 2, drag, tilt, g: G };
  if (s.bumper === "thread")
    return apartRun({ masses: massesOf(s) }, track, {
      places: tied,
      length: glider,
      energy: COILED,
      burn: BURN,
    });
  return gliderRun({ masses: massesOf(s) }, track, {
    places,
    speeds: [s.leftSpeed, s.rightSpeed],
    length: glider,
    giveBack: GIVES_BACK[s.bumper],
  });
}
const runs = new WeakMap<CollisionState, GliderRun>();
/** Their journey, worked out once for each set-up: every frame asks for it. */
export function runOf(s: CollisionState): GliderRun {
  let run = runs.get(s);
  if (!run) runs.set(s, (run = runOn(s, 0)));
  return run;
}

/** The push between them as they touch, or nothing if they never do. */
export function pushOf(s: CollisionState): Push | undefined {
  const { meets, before } = runOf(s);
  if (meets === undefined) return undefined;
  if (s.bumper === "thread") return springPush(massesOf(s), COILED, STIFF.thread);
  return bumpPush(massesOf(s), before[0] - before[1], GIVES_BACK[s.bumper], STIFF[s.bumper]);
}
/** Two that end up hardly moving are watched for this long after they meet, s. */
const WATCH = 3;
/** When there is no more to see, s. */
export function endOf(s: CollisionState) {
  const run = runOf(s);
  return Math.min(run.ends, (run.meets ?? 0) + (run.meets === undefined ? Infinity : WATCH));
}

/** An axis that holds them all, and goes below nought only where one of them does. */
export function axisFor(values: readonly number[]): [number, number] {
  const top = roof(Math.max(...values.map(Math.abs)) * 1.15);
  return [Math.min(...values) < -0.004 ? -top : 0, top];
}

/** What each has, and the two together, at a pair of speeds. */
export function together(s: CollisionState, v: readonly [number, number]) {
  const [m1, m2] = massesOf(s);
  const p = [momentum(m1, v[0]), momentum(m2, v[1])] as const;
  const e = [movingEnergy(m1, v[0]), movingEnergy(m2, v[1])] as const;
  return { p, e, momentum: p[0] + p[1], energy: e[0] + e[1] };
}

export type Outcome = "missed" | "stuck" | "stopped" | "back" | "bounced" | "apart";
export interface CollisionReadings {
  readonly outcome: Outcome;
  /** Speeds just before they meet and just after, m/s. */
  readonly before: readonly [number, number];
  readonly after: readonly [number, number];
  /** Of the two together, kg m/s and J. */
  readonly momentum: readonly [number, number];
  readonly energy: readonly [number, number];
  /** The share of their moving energy, or of the coil's, that they have after they meet. */
  readonly kept: number;
  /** How much momentum the right one gains, which the left one loses, kg m/s. */
  readonly given: number;
}
export function readingsOf(s: CollisionState): CollisionReadings {
  const { meets, before, after } = runOf(s);
  const [was, is] = [together(s, before), together(s, after)];
  const outcome =
    meets === undefined
      ? "missed"
      : s.bumper === "thread"
        ? "apart"
        : s.bumper === "velcro"
          ? Math.abs(after[0]) < 0.02
            ? "stopped"
            : "stuck"
          : after[0] < -0.005
            ? "back"
            : "bounced";
  return {
    outcome,
    before,
    after,
    momentum: [was.momentum, is.momentum],
    energy: [was.energy, is.energy],
    kept: is.energy / (outcome === "apart" ? COILED : was.energy),
    given: is.p[1] - was.p[1],
  };
}

/** t seconds after they are let go; nothing once one has reached an end of the track. */
export function momentOf(s: CollisionState, t: number) {
  const run = runOf(s);
  return t > run.ends ? undefined : run.at(t);
}

/** Where the two balance, m along the track. */
export function centreAt(s: CollisionState, t: number) {
  const now = momentOf(s, t);
  return now ? centreOfMass(massesOf(s), now.x) : Number.NaN;
}

/** The next of a few round numbers at or above a value: a steady end for an axis. */
export function roof(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  return power * [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((n) => n * power >= value * (1 - 1e-9))!;
}
export const spanOf = (s: CollisionState) => roof(endOf(s) * 1.02);

/** Every speed, momentum and total that a run comes to: before they meet, and after. */
export function mostOf(s: CollisionState) {
  const r = readingsOf(s);
  const at = [letGo(s), r.after];
  const all = at.map((v) => together(s, v));
  return {
    speeds: at.flat(),
    momenta: all.flatMap((x) => [...x.p, x.momentum]),
    energy: Math.max(all[0]!.energy, all[1]!.energy),
  };
}

/** The speed they close at and the speed they part at, m/s: a line for each kind of bumper. */
export const partingOf = (s: CollisionState): [number, number] => {
  const { before, after, outcome } = readingsOf(s);
  return outcome === "missed" || outcome === "apart"
    ? [0, 0]
    : [before[0] - before[1], after[1] - after[0]];
};
/** The momentum one loses and the momentum the other gains, kg m/s. */
export const swapOf = (s: CollisionState): [number, number] => {
  const { before, after, given } = readingsOf(s);
  return [momentum(massesOf(s)[0], before[0] - after[0]), given];
};
