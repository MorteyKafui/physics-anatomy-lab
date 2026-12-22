// Helpers every practical's report shares: kept apart from ./content.ts, which carries the
// pendulum's report, so a practical's report and the run review load only what they use.
import {
  formatQuantity,
  type Finding,
  type Quantity,
  type Sheet,
  type Skill,
  type TableDesign,
} from "@pa/analysis";
import { coachIsOn, helpLevelFor, type CoachState, type LabEvent, type Snapshot } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";

/** The help level a skill was done at: "on my own" once the coach is off. */
export const levelOf = (state: CoachState, skill: Skill) =>
  coachIsOn(state) ? helpLevelFor(state, skill) : "on-my-own";

/** A typed answer as the student wrote it, or the worked-out value in the unit given. */
export const answerText = (
  typed: { value: string; unit: string } | undefined,
  worked: Quantity | undefined,
  unit: string,
) =>
  typed && typed.value.trim() !== ""
    ? `${typed.value.trim()} ${typed.unit}`.trim()
    : worked
      ? formatQuantity(worked, 3, unit)
      : undefined;

/** A figure the report draws itself, as at the end of the run. */
export function figureAtTheEnd(
  kind: "bench" | "graph",
  events: readonly LabEvent[],
  caption: string,
): Snapshot {
  const last = events.at(-1);
  return {
    id: `report-${kind}`,
    kind,
    step: "report",
    caption,
    auto: true,
    takenAt: last?.at ?? 0,
    point: { seq: Number.MAX_SAFE_INTEGER, device: "~", id: "~" },
    bench: undefined,
    deleted: false,
  };
}

/** A mistake the coach raised or the work still has. */
export interface ReportMistake {
  rule: string;
  skill: Skill;
  /** Message key; the title and detail are `${key}.title` and `${key}.detail`. */
  key: string;
  params: Record<string, string | number>;
  /** Still in the result, or put right before it. */
  stillIn: boolean;
}

/**
 * What the report worked out on its way, for the Your notes step (ADR 0059): the notes and the
 * report are written from the same numbers, so they cannot disagree.
 */
export interface ReportFacts {
  /** The conclusion the lab would write, whether or not this format has one. */
  conclusion: string;
  /** The graph is the one the question asks for, so the result can be read from it. */
  rightGraph: boolean;
  /** Each result as the student has it, and with the uncertainty their points give. */
  results: { symbol: string; text: string; quoted: string | undefined }[];
  /** What the result can be compared with, once the feedback is read. */
  accepted?: {
    /** The accepted value, with its unit, and what it is of ("aluminium"), if it has a name. */
    text: string;
    name?: string;
    /** How far the student's value is from it, and how far their readings allow, in per cent. */
    off: number;
    allowed: number | undefined;
  };
  /** The table with every column worked out, and each cell's uncertainty. */
  worked: TableDesign;
  uncertainties: ReadonlyMap<string, Readonly<Record<string, number>>>;
  columns: { x: string; y: string };
  sheet: Sheet;
  mistakes: ReportMistake[];
}

const SEVERE = new Set(["error", "warning"]);

/**
 * The readings a table with `room` columns for each setting uses: the latest ones there, so a
 * reading taken again counts in place of the one before it.
 */
export function latestReadings<R>(
  readings: readonly R[],
  setting: (r: R) => number,
  room: number,
): R[] {
  const at = new Map<number, R[]>();
  for (const r of readings) at.set(setting(r), [...(at.get(setting(r)) ?? []), r]);
  return [...at.values()].flatMap((rs) => rs.slice(-Math.max(1, room)));
}

/**
 * Every mistake once: the coach's history, then what is in the work now. A mistake in how the
 * readings were taken (`procedure`) stays in them, so it is still in the result.
 */
export function mistakesOf(
  history: readonly Omit<ReportMistake, "stillIn">[],
  now: readonly Finding[],
  procedure: ReadonlySet<string>,
  rows: readonly { id: string }[],
): ReportMistake[] {
  const out = new Map<string, ReportMistake>();
  // "Row 3": the first row a finding is about, numbered as the table shows it.
  const rowOf = (f: Finding): Record<string, number> => {
    const i = rows.findIndex((r) => r.id === f.rows?.[0]);
    return i >= 0 ? { row: i + 1 } : {};
  };
  for (const { rule, skill, key, params } of history)
    if (!out.has(rule)) out.set(rule, { rule, skill, key, params, stillIn: procedure.has(rule) });
  for (const f of now.filter((x) => SEVERE.has(x.severity)))
    out.set(f.rule, {
      rule: f.rule,
      skill: f.skill,
      key: f.key,
      params: { ...out.get(f.rule)?.params, ...f.params, ...rowOf(f) },
      stillIn: true,
    });
  return sayable([...out.values()]);
}

/**
 * The mistakes whose words can be filled in. One put right long ago may have named a row of the
 * table, and the attempt does not keep which: "Row {row}" is no use to anyone.
 */
export const sayable = <M extends Pick<ReportMistake, "key" | "params">>(mistakes: readonly M[]) =>
  mistakes.filter(
    (m) =>
      !["title", "detail"].some((part) =>
        /\{\w+\}/.test(t(`${m.key}.${part}` as MessageKey, m.params)),
      ),
  );

/** What the coach pointed out and the student put right, for the "Coach's notes" option. */
export const putRight = (mistakes: readonly ReportMistake[]) =>
  mistakes
    .filter((m) => !m.stillIn)
    .map((m) => t("report.note", { title: t(`${m.key}.title` as MessageKey, m.params) }));
