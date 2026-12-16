import type { LabEvent, NewEvent } from "@pa/engine";
import { METRE_RULE } from "@pa/instruments";

import { convergingLens, screenImage, sharpScreenRange } from "./converging-lens";
import {
  decideLensBench,
  lensBenchProjection,
  type LensBenchCommand,
  type LensBenchState,
} from "./converging-lens-bench";
import {
  decidePinsBench,
  lensPins,
  noParallaxStretch,
  pinsBenchProjection,
  pinsView,
  type PinsBenchCommand,
  type PinsBenchState,
} from "./converging-lens-pins";

/**
 * The coach that unsticks, for both lens experiments (Phase 8): the next object distance the
 * question asks for, the place on the scale where the image is sharp (or the search pin shows no
 * parallax), on the rule's least count so a student can land on it with the precise controls, and
 * the next thing to do. A fix that moves several holders is decided step by step against the bench
 * the moves before it left, so a holder is never refused for crossing one that has already moved.
 */

/** The rule's least count, m: every place the coach asks for is a whole number of these. */
const LEAST = METRE_RULE.resolution / 100;
/** A place on the scale, m, to the rule's least count, without float dust. */
export const onScale = (m: number) => Number((Math.round(m / LEAST) * LEAST).toFixed(4));
const same = (a: number, b: number) => Math.abs(a - b) < LEAST / 2;

/** The next of the question's distances not yet read (cm as read against m asked), or undefined when all are. */
export function nextDistance(
  asked: readonly number[],
  read: readonly number[],
): number | undefined {
  return asked.find((d) => !read.some((cm) => Math.abs(cm / 100 - d) < 0.005));
}

/**
 * The screen's place on the scale where the image is sharpest, to the rule's least count: the
 * place in the sharp range nearest its middle. Undefined when there is no real image.
 */
export function sharpScreenAt(b: LensBenchState): number | undefined {
  const u = b.lens - b.object;
  if (!(u > b.world.focalLength)) return undefined;
  const r = sharpScreenRange(b.world, u);
  const mid = onScale(b.lens + (r.from + r.to) / 2);
  for (const d of [0, 1, -1, 2, -2, 3, -3]) {
    const at = onScale(mid + d * LEAST);
    const image = screenImage(b.world, { ...b, screen: at });
    if (image.kind === "image" && image.sharp) return at;
  }
  return mid;
}

/** What the student does next at Measure, in the screen method. */
export type LensMove = "lens" | "focus" | "take" | "done";

export interface LensGuide {
  /** The object distance this reading is for, m, or undefined once every one is read. */
  u: number | undefined;
  /** Where the lens goes for it, and where the screen then shows a sharp image, m on the scale. */
  lensTo: number | undefined;
  screenTo: number | undefined;
  next: LensMove;
}

/** The next reading in the screen method: the lens to its place, the screen to focus, then read. */
export function lensGuide(b: LensBenchState, readU: readonly number[]): LensGuide {
  const u = nextDistance(convergingLens.objectDistances, readU);
  if (u === undefined) return { u, lensTo: undefined, screenTo: undefined, next: "done" };
  const lensTo = onScale(b.object + u);
  if (!same(b.lens, lensTo)) {
    const there = { ...b, lens: lensTo };
    return { u, lensTo, screenTo: sharpScreenAt(there), next: "lens" };
  }
  const screenTo = sharpScreenAt(b);
  const image = screenImage(b.world, b);
  return {
    u,
    lensTo,
    screenTo,
    next: image.kind === "image" && image.sharp ? "take" : "focus",
  };
}

/** The moves that put the lens at `lensTo` and the screen at `screenTo`, the screen first if it must make room. */
export function lensMoves(
  b: LensBenchState,
  lensTo: number,
  screenTo?: number,
): LensBenchCommand[] {
  const lens: LensBenchCommand = { type: "move", part: "lens", to: lensTo };
  if (screenTo === undefined) return [lens];
  const screen: LensBenchCommand = { type: "move", part: "screen", to: screenTo };
  return screenTo > b.screen ? [screen, lens] : [lens, screen];
}

/** A new event as the projection sees it, for deciding the next action of a sequence. */
const asEvent = (e: NewEvent, i: number) =>
  ({
    ...e,
    id: `sequence-${i}`,
    attemptId: "sequence",
    seq: 0,
    device: "sequence",
    at: 0,
  }) as LabEvent;

/** Several actions as one, each decided against the bench the ones before it left. */
export function decideLensSequence(
  b: LensBenchState,
  commands: readonly LensBenchCommand[],
): { events: NewEvent[]; bench: LensBenchState } {
  const events: NewEvent[] = [];
  let now = b;
  for (const c of commands) {
    const d = decideLensBench(now, c);
    if (!d.ok) continue;
    for (const e of d.events) {
      events.push(e);
      now = lensBenchProjection.apply(now, asEvent(e, events.length));
    }
  }
  return { events, bench: now };
}

/**
 * Where the search pin shows no parallax with the image, on the rule's least count, with the eye
 * where it is: the place in the clear stretch nearest its middle. Undefined with no real image.
 */
export function clearPinAt(b: PinsBenchState): number | undefined {
  const x = b.lens - b.object;
  if (!(x > b.world.focalLength)) return undefined;
  const s = noParallaxStretch(b.world, x, b.eye);
  const mid = onScale(b.lens + (s.from + s.to) / 2);
  for (const d of [0, 1, -1, 2, -2]) {
    const at = onScale(mid + d * LEAST);
    const v = pinsView(b.world, { ...b, pin: at });
    if (v.kind === "image" && v.clear) return at;
  }
  return mid;
}

/** What the student does next at Measure, in the two-pin method. */
export type PinsMove = "lens" | "eye" | "find" | "take" | "done";

export interface PinsGuide {
  x: number | undefined;
  lensTo: number | undefined;
  pinTo: number | undefined;
  next: PinsMove;
}

/** The next reading in the two-pin method: the lens to its place, the eye on the axis, the search pin to no parallax. */
export function pinsGuide(b: PinsBenchState, readX: readonly number[]): PinsGuide {
  const x = nextDistance(lensPins.objectDistances, readX);
  if (x === undefined) return { x, lensTo: undefined, pinTo: undefined, next: "done" };
  const lensTo = onScale(b.object + x);
  if (!same(b.lens, lensTo)) {
    return { x, lensTo, pinTo: clearPinAt({ ...b, lens: lensTo, eye: 0 }), next: "lens" };
  }
  if (Math.abs(b.eye) > lensPins.eyeTolerance)
    return { x, lensTo, pinTo: clearPinAt({ ...b, eye: 0 }), next: "eye" };
  const pinTo = clearPinAt(b);
  const v = pinsView(b.world, b);
  return { x, lensTo, pinTo, next: v.kind === "image" && v.clear ? "take" : "find" };
}

/** The moves that put the lens and the search pin in place, the pin first if it must make room. */
export function pinsMoves(b: PinsBenchState, lensTo: number, pinTo?: number): PinsBenchCommand[] {
  const lens: PinsBenchCommand = { type: "move", part: "lens", to: lensTo };
  if (pinTo === undefined) return [lens];
  const pin: PinsBenchCommand = { type: "move", part: "pin", to: pinTo };
  return pinTo > b.pin ? [pin, lens] : [lens, pin];
}

/** Several actions on the pins' bench as one, each decided against the bench the ones before it left. */
export function decidePinsSequence(
  b: PinsBenchState,
  commands: readonly PinsBenchCommand[],
): { events: NewEvent[]; bench: PinsBenchState } {
  const events: NewEvent[] = [];
  let now = b;
  for (const c of commands) {
    const d = decidePinsBench(now, c);
    if (!d.ok) continue;
    for (const e of d.events) {
      events.push(e);
      now = pinsBenchProjection.apply(now, asEvent(e, events.length));
    }
  }
  return { events, bench: now };
}
