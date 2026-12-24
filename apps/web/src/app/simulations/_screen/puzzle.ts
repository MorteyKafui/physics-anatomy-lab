/**
 * "Work it out" (ADR 0071): what a puzzle is, and how an answer is judged. Kept free of React so it is
 * tested on its own. Nothing is marked, counted or kept.
 */
import type { NumberSpec } from "./logic";

interface PuzzleBase {
  readonly id: string;
  /** On its button: "Find an unmarked lens's focal length". */
  readonly name: string;
  /** What to do, in a sentence or two. */
  readonly ask: string;
}

/** Something is not marked, and the apparatus can tell the visitor what it is. */
export interface HiddenPuzzle<S> extends PuzzleBase {
  readonly kind: "hidden";
  /** What the hidden value may be; one is taken by chance each time. */
  readonly secrets: readonly number[];
  /** The bench with that value in it, away from the answer. */
  readonly start: (secret: number) => S;
  /** The value, from the bench as it now stands. */
  readonly answer: (s: S) => number;
  /** The answer's box: "Its focal length, f". */
  readonly label: string;
  readonly unit: string;
  readonly unitName: string;
  readonly spec: NumberSpec;
  /** How near is right: as well as the apparatus can be read. */
  readonly within: number;
  /** One for each "not yet", in order; the last is the whole way to do it. */
  readonly hints: readonly [string, ...string[]];
  /** Said with the answer: how the apparatus gives it. */
  readonly why: (s: S) => string;
  /** What would give it away, put away until it is found. The formulas and readings always are. */
  readonly hides: {
    readonly controls?: readonly string[];
    readonly actions?: readonly string[];
    readonly layers?: readonly string[];
    /** Every graph; or all but one of the run's, which is there to be read: its first, or by its id. */
    readonly graph?: boolean | "others" | { readonly but: string };
    /** The large number at the top of the panel. */
    readonly watch?: boolean;
  };
}

/** Say what will happen, then see it happen on the bench. */
export interface GuessPuzzle<S> extends PuzzleBase {
  readonly kind: "guess";
  readonly from: S;
  readonly to: S;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly right: string;
  readonly why: string;
  /** It is let go to show the answer. */
  readonly go?: boolean;
}

/** A graph is given, and the bench is set until its own graph lies on it. */
export interface MatchPuzzle<S> extends PuzzleBase {
  readonly kind: "match";
  /** The graph against time that is given. */
  readonly track: string;
  /** The set-ups whose graph may be given; one is taken by chance each time. */
  readonly targets: readonly [S, ...S[]];
  readonly start: S;
  /** Whether a set-up's graph lies on the given one, as near as an eye can tell. */
  readonly near: (s: S, target: S) => boolean;
  readonly hints: readonly [string, ...string[]];
  readonly why: (target: S) => string;
}

/** Something to hit: work out the set-up, let it go, and see. Any set-up that hits it is right. */
export interface AimPuzzle<S> extends PuzzleBase {
  readonly kind: "aim";
  /** Where the target may be; one is taken by chance each time. */
  readonly secrets: readonly number[];
  /** The bench with the target there, away from hitting it. */
  readonly start: (secret: number) => S;
  readonly hits: (s: S) => boolean;
  /** Where it went instead: "It landed 12 cm short of the tray." */
  readonly missed: (s: S) => string;
  /** A set-up that hits it, for "Show me". */
  readonly answer: (secret: number) => S;
  readonly hints: readonly [string, ...string[]];
  /** Said of the set-up that hit it, or that was shown. */
  readonly why: (s: S) => string;
  /** What would say where it goes before it is let go, put away until it is hit. */
  readonly hides: HiddenPuzzle<S>["hides"];
}

export type Puzzle<S> = HiddenPuzzle<S> | GuessPuzzle<S> | MatchPuzzle<S> | AimPuzzle<S>;

/** Right when it is as near as the apparatus can be read (and no further off by rounding). */
export const isRight = (said: number, answer: number, within: number) =>
  Math.abs(said - answer) <= within + 1e-9;

/** One of the values by `chance` (0 to 1), never the same twice running where there is a choice. */
export function pickSecret(secrets: readonly number[], chance: number, last?: number): number {
  const others = secrets.length > 1 ? secrets.filter((x) => x !== last) : secrets;
  return others[Math.min(others.length - 1, Math.floor(chance * others.length))]!;
}

/** The hint after so many tries: the next each time, and then the last again. */
export const hintAfter = (hints: readonly string[], tries: number) =>
  tries < 1 ? undefined : hints[Math.min(tries, hints.length) - 1];
