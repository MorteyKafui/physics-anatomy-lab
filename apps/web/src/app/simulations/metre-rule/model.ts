/**
 * The metre rule's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes,
 * and what it does. Kept apart from React so it is tested on its own.
 */
import { METRE_RULE, type Load, type RuleKind } from "@pa/apparatus/metre-rule";
import {
  centreOfGravity,
  momentOf,
  restingTilt,
  rodSpin,
  swing,
  type Hung,
  type Tilt,
} from "@pa/physics";

import { snap } from "../_screen/logic";

export interface RuleState {
  readonly kind: RuleKind;
  /** The mark the knife edge is under, cm. */
  readonly pivot: number;
  readonly orange: Load;
  readonly blue: Load;
}

export const GRAMS = { min: 0, max: 200, step: 10, decimals: 0, fine: 10, coarse: 50 } as const;
export const MARK = { min: 1, max: 99, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 } as const;
export const PIVOT = { min: 10, max: 90, step: 0.1, decimals: 1, fine: 0.1, coarse: 5 } as const;

export const G = 9.80665;
/**
 * The damper in the stand, N m s for each radian: a real rule rocks for minutes, and this one comes to
 * rest in seconds. It changes how soon it is still, never where.
 */
const STAND = { g: G, damping: 0.02, stop: METRE_RULE.stop, bounce: 0.2 } as const;
/** As level as the pointer can show: half a degree, rad. */
const LEVEL = (0.5 * Math.PI) / 180;

/** It opens with orange twice as heavy as blue and as far out, so it leans on its peg. */
export const INITIAL: RuleState = {
  kind: "plain",
  pivot: 50,
  orange: { grams: 100, at: 30 },
  blue: { grams: 50, at: 70 },
};

/** From the knife edge, m to the right. */
const from = (s: RuleState, mark: number) => (mark - s.pivot) / 100;
const loadOf = (s: RuleState, l: Load): Hung => ({
  mass: l.grams / 1000,
  at: from(s, l.at),
  below: METRE_RULE.thread,
});
/** The rule itself: its wood, and the brass plate if it has one. */
export const ruleOf = (s: RuleState): readonly Hung[] => {
  const { wood, below, long, plate } = METRE_RULE;
  const rule = { mass: wood, at: from(s, 50), below, spin: rodSpin(wood, long) };
  return s.kind === "plain"
    ? [rule]
    : [rule, { mass: plate.mass, at: from(s, plate.at), below: plate.below }];
};
const bodiesOf = (s: RuleState) => [loadOf(s, s.orange), loadOf(s, s.blue), ...ruleOf(s)];

/** N cm about the knife edge, to the right. */
const moment = (b: Hung) => momentOf(b, G) * 100;
export interface RuleReadings {
  /** Orange, blue and the rule itself: weights, N, and moments, N cm to the right. */
  readonly weights: readonly [number, number, number];
  readonly moments: readonly [number, number, number];
  /** All that turns it left, and all that turns it right, N cm. */
  readonly left: number;
  readonly right: number;
  readonly net: number;
  /** The mark the rule's own weight acts at, cm. */
  readonly centre: number;
  /** Where it comes to rest with no pegs, rad, right end down. */
  readonly rest: number;
}
export function readingsOf(s: RuleState): RuleReadings {
  const [orange, blue] = [loadOf(s, s.orange), loadOf(s, s.blue)];
  const rule = ruleOf(s);
  const mass = rule.reduce((sum, b) => sum + b.mass, 0);
  const moments = [
    moment(orange),
    moment(blue),
    rule.reduce((sum, b) => sum + moment(b), 0),
  ] as const;
  const add = (way: 1 | -1) => moments.reduce((sum, m) => sum + Math.max(0, m * way), 0);
  return {
    weights: [orange.mass * G, blue.mass * G, mass * G],
    moments,
    left: add(-1),
    right: add(1),
    net: add(1) - add(-1),
    centre: s.pivot + centreOfGravity(rule) * 100,
    rest: restingTilt(bodiesOf(s)),
  };
}
export const balanced = (s: RuleState) => Math.abs(restingTilt(bodiesOf(s))) < LEVEL;
export const swinging = (s: RuleState) => {
  const bodies = bodiesOf(s);
  return (at: Tilt, seconds: number) => swing(bodies, STAND, at, seconds);
};

/** How far a load hangs from the knife edge, cm. */
export const distanceOf = (s: RuleState, l: Load) => Math.abs(l.at - s.pivot);

/** How far out a blue load must hang to balance what is there, cm, for its mass in grams. */
export function neededFor(s: RuleState, grams: number): number {
  const others = moment(loadOf(s, s.orange)) + ruleOf(s).reduce((sum, b) => sum + moment(b), 0);
  return Math.abs(others) / ((grams / 1000) * G);
}
/** That distance for every mass of the blue load, g against cm. */
export const balanceCurve = (s: RuleState): [number, number][] =>
  Array.from({ length: 120 }, (_, i) => {
    // Closer together where it is steep.
    const grams = 4 + 206 * (i / 119) ** 2;
    return [grams, neededFor(s, grams)];
  });
/** Where the blue load is on that graph: nothing out, if it hangs on the side that is down already. */
export const bluePoint = (s: RuleState): [number, number] => {
  const r = readingsOf(s);
  const others = r.moments[0] + r.moments[2];
  const helps = (s.blue.at - s.pivot) * others <= 0;
  return [s.blue.grams, helps ? distanceOf(s, s.blue) : 0];
};

export const slid = (s: RuleState, which: "orange" | "blue", at: number): RuleState => ({
  ...s,
  [which]: { ...s[which], at: snap(at, MARK) },
});
