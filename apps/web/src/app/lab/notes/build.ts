import {
  furthestPoint,
  leastCertain,
  pointsFor,
  quotedUncertainty,
  slipInSlope,
  squareOf,
} from "@pa/analysis";
import { STEPS, type Attempt, type LabEvent, type Step } from "@pa/engine";
import { STEP_FOR_SKILL } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/notes";

import type { ReportFacts, ReportMistake } from "../report/shared";

import type { ExperimentNotes, Note } from "./types";

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
const stepName = (s: Step) => t(`lab.steps.${s}`);
const back = (step: Step) => ({ step, label: t("notes.back", { step: stepName(step) }) });

/** A percentage as a note says it: "0.5", "4.2", "11". */
export const percent = (p: number) => (p < 10 ? Math.max(p, 0.1).toFixed(1) : p.toFixed(0));

/** "1 small square", "2.5 small squares": to half a square, as a student counts them. */
export function squares(n: number): string {
  const half = Math.round(Math.abs(n) * 2) / 2;
  return half === 1 ? t("notes.square.one") : t("notes.square.many", { n: half });
}

/** Too few readings, or too close together, are shown by the table and put right at the bench. */
const AT_THE_BENCH = new Set(["table-too-few-rows", "table-narrow-range"]);
const stepFor = (m: ReportMistake): Step =>
  AT_THE_BENCH.has(m.rule) ? "measure" : STEP_FOR_SKILL[m.skill];
const order = (m: ReportMistake) => STEPS.indexOf(stepFor(m));

/** Mistakes still in the result, the ones that matter most first; a page of them helps nobody. */
const MOST_MISTAKES = 3;
/** Beyond this, one slip of a small square moves the slope more than a careful graph allows. */
const CLOSE_TOGETHER = 5;

/** The result, how sure of it the readings make the student, and what it can be compared with. */
function resultNote(facts: ReportFacts, points: number, curve: boolean, explained: boolean): Note {
  const { results, accepted } = facts;
  if (!facts.rightGraph || !results.length)
    return {
      id: "result",
      title: t("notes.result.none.title"),
      text: [t(facts.rightGraph ? "notes.result.unfinished" : "notes.result.otherGraph")],
      go: back(facts.rightGraph ? "analyse" : "plot"),
    };
  const symbols = results.map((r) => r.symbol).join(" and ");
  const quoted = results.flatMap((r) => (r.quoted ? [`${r.symbol} = ${r.quoted}`] : []));
  const sure = quoted.length
    ? t(
        curve
          ? "notes.result.readings"
          : results.length > 1
            ? "notes.result.lines"
            : "notes.result.line",
        { quoted: quoted.join(" and ") },
      )
    : !curve && points < 3
      ? t("notes.result.few")
      : t("notes.result.plain");
  return {
    id: "result",
    title: t(results.length > 1 ? "notes.result.titles" : "notes.result.title", { symbols }),
    text: [
      ...(accepted
        ? [
            t(accepted.name ? "notes.result.named" : "notes.result.accepted", {
              accepted: accepted.text,
              name: accepted.name ?? "",
              off: percent(accepted.off),
            }) +
              (accepted.allowed === undefined
                ? ""
                : ` ${t(
                    accepted.off <= accepted.allowed
                      ? "notes.result.inside"
                      : explained
                        ? "notes.result.outside"
                        : curve
                          ? "notes.result.run"
                          : "notes.result.same",
                    { allowed: percent(accepted.allowed) },
                  )}`),
          ]
        : []),
      sure,
    ],
    figure: results[0]!.text,
    ...(results[1] ? { small: `${results[1].symbol} = ${results[1].text}` } : {}),
  };
}

/** Every note on a run, in the order they are read. Pure. */
export function notesFor(
  experiment: ExperimentNotes,
  attempt: Attempt,
  events: readonly LabEvent[],
): { notes: Note[]; conclusion: string } {
  const { facts } = experiment.report(attempt, events);
  const { worked, uncertainties, columns, sheet } = facts;
  const curve = experiment.curve === true;
  const points = pointsFor(worked, columns.x, columns.y);
  const square = squareOf(sheet.y);
  const still = facts.mistakes.filter((m) => m.stillIn).sort((a, b) => order(a) - order(b));
  // The point furthest from the best line through all of them.
  const far = curve
    ? undefined
    : furthestPoint(
        points,
        square,
        points.map((p) => {
          const u = uncertainties.get(p.row);
          return u && { x: u[columns.x], y: u[columns.y] };
        }),
      );
  const notes: Note[] = [
    resultNote(
      facts,
      points.length,
      curve,
      still.some((m) => !AT_THE_BENCH.has(m.rule)) || far?.again === true,
    ),
  ];

  // What went well: the experiment's own way of keeping errors small, or how the points spread.
  const good = experiment.good?.(attempt, events, facts);
  if (good) notes.push(good);
  else if (!curve && !experiment.good && facts.rightGraph) {
    const slip = slipInSlope(points, square);
    if (slip !== undefined)
      notes.push(
        slip <= CLOSE_TOGETHER
          ? {
              id: "good",
              title: t("notes.spread.title"),
              text: [t("notes.spread.text", { p: percent(slip), double: percent(2 * slip) })],
              figure: `${percent(slip)}%`,
              small: t("notes.not", { value: `${percent(2 * slip)}%` }),
            }
          : {
              id: "close",
              title: t("notes.close.title"),
              text: [t("notes.close.text", { p: percent(slip) })],
              figure: `${percent(slip)}%`,
              go: back("measure"),
            },
      );
  }

  // What cost accuracy: mistakes still in the result, then the least certain reading.
  for (const m of still.slice(0, MOST_MISTAKES))
    notes.push({
      id: `mistake-${m.rule}`,
      title: msg(`${m.key}.title`, m.params),
      text: [msg(`${m.key}.detail`, m.params)],
      go: back(stepFor(m)),
    });
  const worst = leastCertain(worked, uncertainties);
  if (worst) {
    const { column, uncertainty } = worst;
    const q = quotedUncertainty(uncertainty);
    const u = `${q.value.toFixed(q.decimals)} ${column.unit}`.trim();
    // A mean is quoted to the place its ± is known to; a reading as it was read.
    const shown = column.role === "mean" ? Number(worst.text).toFixed(q.decimals) : worst.text;
    const text = `${shown} ${column.unit}`.trim();
    const p = percent(worst.percent);
    notes.push({
      id: "certain",
      title: t("notes.certain.title", { symbol: column.symbol }),
      text: [
        column.role === "mean"
          ? t("notes.certain.mean", {
              quoted: `${shown} ± ${u}`,
              p,
            })
          : t("notes.certain.reading", { text, u, p }),
      ],
      figure: `± ${u}`,
      small: t("notes.certain.of", { p, text }),
    });
  }

  // The reading worth taking again, by its distance from the best line through all of them.
  const given = worked.columns.find((c) => c.role === "given");
  if (curve) {
    notes.push({
      id: "again",
      title: t("notes.twice.title", { symbol: facts.results[0]?.symbol ?? "" }),
      text: [t("notes.twice.text")],
      go: { step: "measure", label: t("notes.twice.do") },
    });
  } else if (points.length < 3) {
    notes.push({
      id: "again",
      title: t("notes.more.title"),
      text: [t("notes.more.text", { n: points.length })],
      go: { step: "measure", label: t("notes.more.do") },
    });
  } else {
    const row = far && worked.rows.find((r) => r.id === points[far.index]!.row);
    if (far && row) {
      const at = given ?? worked.columns.find((c) => c.id === columns.x)!;
      const value = `${(row.cells[at.id] ?? "").trim()} ${at.unit}`.trim();
      const setting = `${at.symbol} = ${value}`;
      const n = squares(far.squares);
      const allowed = far.allowed === undefined ? undefined : squares(Math.max(far.allowed, 0.5));
      notes.push(
        far.again
          ? {
              id: "again",
              title: t("notes.again.title"),
              text: [
                `${t(far.squares > 0 ? "notes.again.high" : "notes.again.low", { setting, n })} ${
                  allowed === undefined
                    ? t("notes.again.more")
                    : t("notes.again.allowed", { allowed })
                }`,
                t("notes.again.then"),
              ],
              figure: value,
              small: t("notes.off", { n }),
              go: { step: "measure", label: t("notes.again.do") },
            }
          : {
              id: "again",
              title: t("notes.fine.title"),
              text: [
                Math.abs(far.squares) < 1
                  ? t("notes.fine.near", { setting })
                  : t("notes.fine.allowed", { setting, n, allowed: allowed ?? "" }),
              ],
              go: { step: "measure", label: t("notes.again.do") },
            },
      );
    }
  }

  // What the coach pointed out and the student put right.
  const right = facts.mistakes.filter((m) => !m.stillIn);
  if (right.length)
    notes.push({
      id: "right",
      title: t("notes.right.title"),
      text: [t("notes.right.text")],
      list: [...new Set(right.map((m) => msg(`${m.key}.title`, m.params)))],
    });

  return { notes, conclusion: facts.conclusion };
}
