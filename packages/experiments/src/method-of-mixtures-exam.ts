import type { Finding } from "@pa/analysis";
import { finalTemperature, WATER_SPECIFIC_HEAT_CAPACITY } from "@pa/physics";

import {
  all,
  byFindings,
  graphMarks,
  precautionsMark,
  rows,
  totalled,
  twoLess,
} from "./exam-marks";
import { methodOfMixtures } from "./method-of-mixtures";
import { mixturesSheet } from "./method-of-mixtures-sheets";
import type { Mark, MarkedSection } from "./pendulum-exam";

/**
 * Exam mode for the method of mixtures (master plan, "Exam mode"): the same WASSCE hour and
 * sections as the other practicals, with this practical's rubric and part (b).
 *
 * The rubric's marks and the questions are a draft for the physics reviewer (AGENTS.md rule 1),
 * drawn from the rules the lab already checks. 25 marks in all: set-up 2, tabulation 10, graph 8,
 * calculations 5.
 */

/** Everything the rubric looks at, worked out from the handed-in attempt. */
export interface MixturesExamFacts {
  /** Every mixture with the lid on, and stirred. */
  covered: boolean;
  stirred: boolean;
  /** Distinct volumes read, and readings taken before the thermometer stopped rising. */
  volumes: number;
  early: number;
  /** A table with readings in it, its findings (no "good" ones), and its formula columns. */
  tabulated: boolean;
  table: readonly Finding[];
  formulaColumns: readonly string[];
  /** Whether any point is plotted, the graph is V against 1/T, a line and a triangle drawn. */
  plotted: boolean;
  rightGraph: boolean;
  line: boolean;
  triangle: boolean;
  graph: readonly Finding[];
  /** Answers written, and the findings on them. */
  slope: boolean;
  intercept: boolean;
  W: boolean;
  analysis: readonly Finding[];
  /** Precautions the student wrote. */
  precautions: number;
}

/** Mark a handed-in mixtures script against the draft rubric. Pure. 25 marks in all. */
export function markMixturesScript(f: MixturesExamFacts): {
  sections: MarkedSection[];
  got: number;
  of: number;
} {
  const worked = f.table.filter(
    (x) => x.rule === "table-derived-arithmetic" && f.formulaColumns.includes(x.column ?? ""),
  );
  const inverseMark: Mark =
    f.formulaColumns.length < 1
      ? { id: "inverse", got: 0, of: 2, lost: { key: "noInverse" } }
      : twoLess("inverse", rows(worked), "rows");
  const noTable = (id: string, of: number): Mark => ({ id, got: 0, of, lost: { key: "noTable" } });
  const answered = (id: "slope" | "intercept" | "W", of: number) =>
    all(id, of, f[id] && !f.analysis.some((x) => x.column === id), {
      key: f[id] ? "answer" : "noAnswer",
    });

  const sections: MarkedSection[] = [
    {
      id: "diagram",
      of: 2,
      got: 0,
      items: [
        all("covered", 1, f.covered, { key: "covered" }),
        all("stirred", 1, f.stirred, { key: "stirred" }),
      ],
    },
    {
      id: "tabulation",
      of: 10,
      got: 0,
      items: !f.tabulated
        ? [
            noTable("volumes", 2),
            noTable("highest", 2),
            noTable("headings", 2),
            noTable("decimals", 2),
            noTable("inverse", 2),
          ]
        : [
            f.volumes >= 4
              ? { id: "volumes", got: 2, of: 2 }
              : {
                  id: "volumes",
                  got: f.volumes >= 3 ? 1 : 0,
                  of: 2,
                  lost: { key: "volumes", params: { n: f.volumes } },
                },
            // With no mixture made there is nothing done to give a mark for.
            f.volumes > 0
              ? twoLess("highest", f.early, "early")
              : { id: "highest", got: 0, of: 2, lost: { key: "noReadings" } },
            byFindings(
              "headings",
              f.table.filter((x) => x.rule === "table-heading-unit"),
              "headings",
            ),
            byFindings(
              "decimals",
              f.table.filter((x) =>
                [
                  "table-precision-vs-instrument",
                  "table-inconsistent-decimals",
                  "table-unit-slip",
                ].includes(x.rule),
              ),
              "thermometerDecimals",
            ),
            inverseMark,
          ],
    },
    {
      id: "graph",
      of: 8,
      got: 0,
      items: graphMarks(f, f.rightGraph, "axesMixtures"),
    },
    {
      id: "calculations",
      of: 5,
      got: 0,
      items: [
        answered("slope", 1),
        answered("intercept", 1),
        answered("W", 1),
        precautionsMark(f.precautions),
      ],
    },
  ];
  return totalled(sections);
}

/**
 * Part (b): the follow-up questions the book sets with this practical (one mixing worked out by
 * hand, the vacuum flask, and the clinical thermometer), with every number worked from the
 * approved apparatus, never typed in.
 */
export function mixturesFollowUps() {
  const M = methodOfMixtures;
  const s = mixturesSheet();
  const W = Math.round(s.waterEquivalent * 10) / 10;
  const cold = M.volumes[0];
  const water = (grams: number, temperature: number) => ({
    mass: grams / 1000,
    specificHeatCapacity: WATER_SPECIFIC_HEAT_CAPACITY,
    temperature,
  });
  // The calorimeter as its water equivalent, at the cold water's temperature.
  const final = finalTemperature([water(M.hot.volume, M.hot.temperature), water(cold + W, M.room)]);
  return [
    {
      id: "one-mixing",
      params: {
        hot: M.hot.volume,
        hotT: M.hot.temperature.toFixed(0),
        cold,
        coldT: M.room.toFixed(0),
        W: W.toFixed(1),
        coldW: (cold + W).toFixed(1),
        total: (M.hot.volume + cold + W).toFixed(1),
        final: final.toFixed(1),
      },
    },
    { id: "flask", params: {} },
    { id: "clinical", params: {} },
  ] as const;
}
