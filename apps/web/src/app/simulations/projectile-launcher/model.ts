/**
 * The projectile launcher's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor
 * makes, and the flight it gives. Kept apart from React so it is tested on its own.
 */
import { TARGET, TRAY } from "@pa/apparatus/projectile-launcher";
import {
  AIR_DENSITY,
  dropBall,
  firstMeeting,
  fly,
  forcesInFlight,
  placeById,
  rangeNoAir,
  type Ball,
  type Flight,
  type FlightMoment,
} from "@pa/physics";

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
  readonly place: (typeof PLACES)[number];
  /** A ball held up by a magnet: none, let go as the launched one leaves, or held on. */
  readonly target: (typeof TARGETS)[number];
  /** A tray of sand to land in (a puzzle's): how far along it is, cm; 0 for none. */
  readonly tray: number;
}

export const ANGLE = { min: 0, max: 80, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;
export const PLACES = ["earth", "moon", "mars"] as const;
export const TARGETS = ["none", "drop", "still"] as const;
export const SPEED = { min: 1, max: 5, step: 0.1, decimals: 1, fine: 0.1, coarse: 1 } as const;
export const HEIGHT = { min: 15, max: 45, step: 5, decimals: 0, fine: 5, coarse: 10 } as const;
/** A 25 mm steel ball at 7,850 kg/m³, and a match table tennis ball (ITTF: 40 mm and 2.7 g). */
export const BALLS: Readonly<Record<BallId, Ball>> = {
  steel: { mass: 7850 * (Math.PI / 6) * 0.025 ** 3, diameter: 0.025 },
  light: { mass: 0.0027, diameter: 0.04 },
};
export const BALL_IDS = ["steel", "light"] as const;

/** Thin steel, 0.3 mm, so that the magnet holds it: 4π × 25² mm² of that is 18 g. */
const HOLLOW: Ball = {
  mass: 7850 * (Math.PI / 6) * (TARGET.diameter ** 3 - (TARGET.diameter - 0.0006) ** 3),
  diameter: TARGET.diameter,
};

export const INITIAL: LaunchState = {
  angle: 20,
  speed: 4,
  height: 15,
  ball: "steel",
  air: true,
  place: "earth",
  target: "none",
  tray: 0,
};

export const gOf = (s: LaunchState) => placeById(s.place).g;
/** Seconds across the graph: longer where things fall slowly. */
export const SPANS = { earth: 1.2, mars: 2, moon: 3 } as const;
/** The bench's paper is this long, and the stage this tall, m. */
const ROOM = { long: 3.1, tall: 1.69 };

/** The fastest it can be launched, m/s, and stay on the bench and the stage whatever the angle. */
export function fastestOf(s: LaunchState): number {
  const [g, h] = [gOf(s), s.height / 100];
  const steep = Math.sin((ANGLE.max * Math.PI) / 180);
  for (let tenths = SPEED.max * 10; tenths > SPEED.min * 10; tenths--) {
    const u = tenths / 10;
    // With no air, the angle that sends it furthest has tan θ = u ÷ √(u² + 2gh).
    const far = rangeNoAir(u, Math.atan(u / Math.sqrt(u * u + 2 * g * h)), h, g);
    if (far <= ROOM.long && h + (u * steep) ** 2 / (2 * g) <= ROOM.tall) return u;
  }
  return SPEED.min;
}
/** The set-up, slowed if its ball would leave the bench. */
export function fitted(s: LaunchState): LaunchState {
  const most = fastestOf(s);
  return s.speed > most ? { ...s, speed: most } : s;
}
export const launchOf = (s: LaunchState) => ({
  ball: BALLS[s.ball],
  speed: s.speed,
  angle: (s.angle * Math.PI) / 180,
  height: s.height / 100,
  g: gOf(s),
  air: s.air ? AIR_DENSITY : 0,
});

/** The newest flights worked out: the ball, its graph and its readings all ask for the same one. */
const known = new Map<string, Flight>();
export function flightOf(s: LaunchState): Flight {
  const key = `${s.angle} ${s.speed} ${s.height} ${s.place} ${s.air ? s.ball : "free"}`;
  const had = known.get(key);
  if (had) return had;
  const flight = fly(launchOf(s));
  known.set(key, flight);
  if (known.size > 400) known.delete(known.keys().next().value!);
  return flight;
}
export const freeOf = (s: LaunchState) => flightOf({ ...s, air: false });

const falls = new Map<string, Flight>();
/** How high the target's middle is after so long, m. */
export function targetOf(s: LaunchState): ((t: number) => number) | null {
  if (s.target === "none") return null;
  if (s.target === "still") return () => TARGET.y;
  const key = `${s.place} ${s.air}`;
  // It comes to rest on the bench, not in it.
  const r = TARGET.diameter / 2;
  const fall =
    falls.get(key) ??
    dropBall({ ball: HOLLOW, height: TARGET.y - r, g: gOf(s), air: s.air ? AIR_DENSITY : 0 });
  falls.set(key, fall);
  return (t) => fall.at(t).y + r;
}

const meetings = new Map<string, FlightMoment | null>();
/** Where and when the ball hits the target, or null. */
export function metOf(s: LaunchState): FlightMoment | null {
  const target = targetOf(s);
  if (!target) return null;
  const key = `${s.angle} ${s.speed} ${s.height} ${s.place} ${s.ball} ${s.air} ${s.target}`;
  const had = meetings.get(key);
  if (had !== undefined) return had;
  const flight = flightOf(s);
  const t = firstMeeting(
    flight.at,
    (time) => ({ x: TARGET.x, y: target(time) }),
    (BALLS[s.ball].diameter + TARGET.diameter) / 2,
    flight.landing.t,
  );
  const met = t === undefined ? null : flight.at(t);
  meetings.set(key, met);
  if (meetings.size > 200) meetings.delete(meetings.keys().next().value!);
  return met;
}
/** When the run is over: as it hits the target, or lands. */
export const endOf = (s: LaunchState) => metOf(s)?.t ?? flightOf(s).landing.t;
/** Whether it lands in the tray. */
export const inTray = (s: LaunchState) =>
  s.tray > 0 && Math.abs(flightOf(s).landing.x - s.tray / 100) <= TRAY;

/** The weight and drag, in shares of the ball's weight on Earth, and its acceleration in Earth's g. */
export function sharesOf(s: LaunchState, now: FlightMoment) {
  const f = forcesInFlight(launchOf(s), now);
  const g = placeById("earth").g;
  const whole = BALLS[s.ball].mass * g;
  return {
    weight: f.weight / whole,
    drag: { x: f.drag.x / whole, y: f.drag.y / whole },
    acceleration: { x: f.acceleration.x / g, y: f.acceleration.y / g },
  };
}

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
  /** How fast it is still going along as it lands, m/s. */
  readonly ends: number;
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
    ends: landing.vx,
    landing: Math.hypot(landing.vx, landing.vy),
    short: (freeOf(s).landing.x - landing.x) * 100,
  };
}
