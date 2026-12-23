/**
 * The projectile launcher's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and the flight it gives. Kept apart from React so it is tested on its own.
 */
import { AIR_DENSITY, fly, placeById, type Ball, type Flight } from "@pa/physics";

export type BallId = "steel" | "light";
export interface LaunchState {
  /** Degrees above level. */
  readonly angle: number;
  /** m/s. */
  readonly speed: number;
  /** The mouth above the bench, cm. */
  readonly height: number;
  readonly ball: BallId;
  readonly air: boolean;
}

export const ANGLE = { min: 0, max: 80, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;
export const SPEED = { min: 2, max: 5, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 } as const;
export const HEIGHT = { min: 15, max: 45, step: 5, decimals: 0, fine: 5, coarse: 10 } as const;
/** A 25 mm steel ball at 7,850 kg/m³, and a match table tennis ball (ITTF: 40 mm and 2.7 g). */
export const BALLS: Readonly<Record<BallId, Ball>> = {
  steel: { mass: 7850 * (Math.PI / 6) * 0.025 ** 3, diameter: 0.025 },
  light: { mass: 0.0027, diameter: 0.04 },
};
export const BALL_IDS = ["steel", "light"] as const;

export const INITIAL: LaunchState = { angle: 20, speed: 4, height: 15, ball: "steel", air: true };

const G = placeById("earth").g;
export const launchOf = (s: LaunchState) => ({
  ball: BALLS[s.ball],
  speed: s.speed,
  angle: (s.angle * Math.PI) / 180,
  height: s.height / 100,
  g: G,
  air: s.air ? AIR_DENSITY : 0,
});

/** The newest flights worked out: the ball, its graph and its readings all ask for the same one. */
const known = new Map<string, Flight>();
export function flightOf(s: LaunchState): Flight {
  const key = `${s.angle} ${s.speed} ${s.height} ${s.air ? s.ball : "free"}`;
  const had = known.get(key);
  if (had) return had;
  const flight = fly(launchOf(s));
  known.set(key, flight);
  if (known.size > 400) known.delete(known.keys().next().value!);
  return flight;
}
export const freeOf = (s: LaunchState) => flightOf({ ...s, air: false });

/** Where it lands for every angle, degrees against metres. */
export const rangeCurve = (s: LaunchState): [number, number][] =>
  Array.from({ length: ANGLE.max - ANGLE.min + 1 }, (_, i) => {
    const angle = ANGLE.min + i;
    return [angle, flightOf({ ...s, angle }).landing.x];
  });

/** The angle that sends it furthest, degrees, and how far. */
export const furthestOf = (s: LaunchState) =>
  rangeCurve(s).reduce((best, now) => (now[1] > best[1] ? now : best));

export interface LaunchReadings {
  /** m, s and m. */
  readonly range: number;
  readonly time: number;
  readonly top: number;
  /** m/s: along, up at the start, and how fast it lands. */
  readonly along: number;
  readonly up: number;
  readonly landing: number;
  /** How far short of the no-air path it lands, cm. */
  readonly short: number;
}
export function readingsOf(s: LaunchState): LaunchReadings {
  const { landing, top, at } = flightOf(s);
  const start = at(0);
  return {
    range: landing.x,
    time: landing.t,
    top: top.y,
    along: start.vx,
    up: start.vy,
    landing: Math.hypot(landing.vx, landing.vy),
    short: (freeOf(s).landing.x - landing.x) * 100,
  };
}
