/**
 * Fix the experiment (design/mockups/FixExperiment.dc.html, approved 17 December 2026): a practice
 * mode where a student is given a wrong result and picks the mistake that caused it. Each choice
 * is replayed with the practical's own model, so the student sees which way, and how far, that
 * mistake pushes the result.
 *
 * The screen is shared by every practical. A practical brings only its own part: the numbers it
 * starts from, how its result is worked out, its mistakes as changes to those numbers, and its
 * questions. Every number comes from packages/physics through that part (AGENTS.md rule 1); the
 * verdict on each choice is worked out from the numbers, never written in.
 */
import type { Step } from "@pa/engine";

/** One number on a tile: its value in the unit shown, and how many decimal places to show. */
export interface FixTile {
  readonly id: string;
  readonly value: number;
  readonly unit: string;
  readonly digits: number;
}

/** A mistake, as a change to the numbers a careful student would have. */
export interface FixCause<I> {
  readonly id: string;
  /** The step where the mistake is made, and where the lab teaches the precaution. */
  readonly step: Step;
  readonly apply: (right: I) => I;
}

/** A practical's own part of Fix the experiment. */
export interface FixPractical<I> {
  readonly experiment: string;
  /** The numbers a careful student would have. */
  readonly right: I;
  /** The tiles the screen shows for a set of numbers; by default the last is the result. */
  readonly tiles: (numbers: I) => readonly FixTile[];
  readonly causes: readonly FixCause<I>[];
  /**
   * The questions, in order: the mistake that was made and the four causes offered (it among
   * them). A question may start from other numbers than `right`, such as another object distance.
   */
  readonly questions: readonly {
    readonly id: string;
    readonly answer: string;
    readonly choices: readonly string[];
    readonly right?: I;
    /** The tile the question is about, when it is not the last. */
    readonly result?: string;
  }[];
}

/** One question as the screen shows it, every number worked out. */
export interface FixQuestion {
  readonly id: string;
  readonly experiment: string;
  /** The tile the question is about: the result that came out wrong. */
  readonly result: string;
  /** The student's tiles: the right numbers with the mistake made. */
  readonly given: readonly FixTile[];
  /** The tiles a careful student would have. */
  readonly right: readonly FixTile[];
  readonly answer: string;
  readonly choices: readonly FixChoice[];
}

export interface FixChoice {
  readonly cause: string;
  readonly step: Step;
  /** The tiles if this were the only mistake. */
  readonly tiles: readonly FixTile[];
  readonly verdict: FixVerdict;
}

/**
 * What a cause would do to the result, against what went wrong: it explains the result, it pushes
 * the result the other way, it pushes it the right way by much less or much more, or it leaves the
 * result as it was.
 */
export type FixVerdict = "right" | "wrong-way" | "too-small" | "too-big" | "no-effect";

/** Within this fraction of the result, a change is no change: the tiles show none. */
const NO_EFFECT = 1e-4;
/** A cause explains the result when its change is within this factor of what went wrong. */
const EXPLAINS = 1.25;

/** The verdict on a cause from the result it gives, against the right result and the student's. */
export function verdictOf(right: number, given: number, withCause: number): FixVerdict {
  const scale = Math.max(Math.abs(right), Number.MIN_VALUE);
  const wrong = given - right;
  const moved = withCause - right;
  if (Math.abs(moved) / scale < NO_EFFECT) return "no-effect";
  if (Math.sign(moved) !== Math.sign(wrong)) return "wrong-way";
  const ratio = moved / wrong;
  if (ratio < 1 / EXPLAINS) return "too-small";
  if (ratio > EXPLAINS) return "too-big";
  return "right";
}

/** The result: the tile with this id, or the last. */
export const resultOf = (tiles: readonly FixTile[], id?: string): FixTile => {
  const tile = id === undefined ? tiles[tiles.length - 1] : tiles.find((t) => t.id === id);
  if (!tile) throw new RangeError(`no tile "${id ?? "last"}"`);
  return tile;
};

/** A practical's questions with every number worked out. */
export function fixQuestions<I>(p: FixPractical<I>): FixQuestion[] {
  const byId = new Map(p.causes.map((c) => [c.id, c]));
  const cause = (id: string) => {
    const c = byId.get(id);
    if (!c) throw new RangeError(`${p.experiment}: no cause "${id}"`);
    return c;
  };
  return p.questions.map((q) => {
    const start = q.right ?? p.right;
    const right = p.tiles(start);
    const given = p.tiles(cause(q.answer).apply(start));
    const result = resultOf(right, q.result).id;
    const r = resultOf(right, result).value;
    const g = resultOf(given, result).value;
    return {
      id: q.id,
      experiment: p.experiment,
      result,
      given,
      right,
      answer: q.answer,
      choices: q.choices.map((id) => {
        const c = cause(id);
        const tiles = p.tiles(c.apply(start));
        return {
          cause: id,
          step: c.step,
          tiles,
          verdict: verdictOf(r, g, resultOf(tiles, result).value),
        };
      }),
    };
  });
}

/** A tile's value as the screen shows it. */
export const shown = (t: FixTile): string => t.value.toFixed(t.digits);
