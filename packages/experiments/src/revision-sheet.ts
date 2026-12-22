/**
 * The revision sheet (design/mockups/RevisionSheet.dc.html, approved 18 December 2026): a fourth
 * print sheet for every practical, on one page, with the formula, what to plot, the precautions and
 * the sources of error, numbers to remember, and an "If you see this → likely cause → fix" table.
 *
 * Each practical declares its own part in revision-<id>.ts, imported by path. The table's rows are
 * the practical's Fix the experiment mistakes, each replayed on the careful numbers by the
 * practical's own model, so every effect it shows is worked out (AGENTS.md rule 1). The words are
 * the lab's (packages/i18n): the causes and fixes from Fix the experiment, and the precautions and
 * sources of error from the report.
 */
import type { Step } from "@pa/engine";

import type { FixPractical } from "./fix-the-experiment";

type Params = Readonly<Record<string, string | number>>;

/** A result the table reports, and whether its change reads best as a percentage or in its unit. */
export interface RevisionResult {
  readonly id: string;
  readonly as: "percent" | "unit";
}

/** A number to remember: worked out by the physics, or a stated fact of the lab. */
export interface RevisionNumber {
  readonly id: string;
  /** As the sheet prints it, with its unit. */
  readonly value: string;
  /** The numbers its label and note quote. */
  readonly params?: Params;
}

/** A message the sheet prints, with the numbers it quotes. */
export interface RevisionLine {
  readonly key: string;
  readonly params?: Params;
}

/** A practical's own part of the revision sheet. */
export interface RevisionPractical<I> {
  readonly experiment: string;
  /** The group its Fix the experiment words are filed under (fix.cause.<copy>.<id>). */
  readonly copy: string;
  /** The practical's Fix the experiment part: its mistakes and its model. */
  readonly fix: FixPractical<I>;
  /** The results the table reports, most telling first. */
  readonly results: readonly RevisionResult[];
  /** The numbers the formula, the plot and the bench's words quote. */
  readonly params: Params;
  readonly numbers: readonly RevisionNumber[];
  /** The precautions, as examiners want them written, and the sources of error. */
  readonly precautions: readonly RevisionLine[];
  readonly sources: readonly RevisionLine[];
}

/** One result's change with a mistake made. */
export interface RevisionEffect {
  readonly id: string;
  readonly unit: string;
  readonly digits: number;
  readonly as: RevisionResult["as"];
  readonly right: number;
  readonly value: number;
  /** value − right, in the unit. */
  readonly change: number;
  /** The change as a fraction of the right value. */
  readonly fraction: number;
  /** Whether the change is no change (as Fix the experiment counts it). */
  readonly none: boolean;
}

/** A row of the table: what the student sees, the mistake, and where the lab teaches it. */
export interface RevisionRow {
  readonly cause: string;
  readonly step: Step;
  readonly effects: readonly RevisionEffect[];
  /** False when the mistake changes none of the results: it is never the cause. */
  readonly changes: boolean;
}

/** Within this fraction of the result, a change is no change (fix-the-experiment.ts). */
const NO_EFFECT = 1e-4;

/**
 * The table's rows: every mistake replayed on the careful numbers, the largest effect first, and
 * the mistakes that change nothing last.
 */
export function revisionRows<I>(p: RevisionPractical<I>): RevisionRow[] {
  const right = p.fix.tiles(p.fix.right);
  const tile = (tiles: ReturnType<typeof p.fix.tiles>, id: string) => {
    const t = tiles.find((x) => x.id === id);
    if (!t) throw new RangeError(`${p.experiment}: no result "${id}"`);
    return t;
  };
  const rows = p.fix.causes.map((c) => {
    const tiles = p.fix.tiles(c.apply(p.fix.right));
    const effects = p.results.map((r): RevisionEffect => {
      const a = tile(right, r.id);
      const b = tile(tiles, r.id);
      const scale = Math.max(Math.abs(a.value), Number.MIN_VALUE);
      const change = b.value - a.value;
      return {
        id: r.id,
        unit: a.unit,
        digits: a.digits,
        as: r.as,
        right: a.value,
        value: b.value,
        change,
        fraction: change / scale,
        none: Math.abs(change) / scale < NO_EFFECT,
      };
    });
    return { cause: c.id, step: c.step, effects, changes: effects.some((e) => !e.none) };
  });
  const size = (r: RevisionRow) => Math.max(...r.effects.map((e) => Math.abs(e.fraction)));
  return [
    ...rows.filter((r) => r.changes).sort((a, b) => size(b) - size(a)),
    ...rows.filter((r) => !r.changes),
  ];
}

/** How far one mistake moves a result, as a fraction of the right value. */
export function causeEffect<I>(fix: FixPractical<I>, cause: string, result: string): number {
  const c = fix.causes.find((x) => x.id === cause);
  if (!c) throw new RangeError(`${fix.experiment}: no cause "${cause}"`);
  const a = fix.tiles(fix.right).find((t) => t.id === result);
  const b = fix.tiles(c.apply(fix.right)).find((t) => t.id === result);
  if (!a || !b) throw new RangeError(`${fix.experiment}: no result "${result}"`);
  return (b.value - a.value) / a.value;
}

/** A number as the sheet prints it: fixed places or significant figures, with a true minus. */
export const printed = (v: number, digits: number, how: "fixed" | "sf" = "fixed") =>
  (how === "fixed" ? v.toFixed(digits) : v.toPrecision(digits)).replace(/^-/, "−");

/** A percentage as the sheet prints it: whole above 1 %, one place below. */
export const percent = (fraction: number) => {
  const p = Math.abs(fraction) * 100;
  return p >= 1 ? p.toFixed(0) : p.toFixed(1);
};
