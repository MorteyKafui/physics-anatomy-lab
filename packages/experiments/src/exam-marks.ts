import type { Finding } from "@pa/analysis";

import type { Mark, MarkedSection } from "./pendulum-exam";

/** What the exams' rubrics share: how a mark is given or lost, and the marks every script has. */

export const all = (id: string, of: number, ok: boolean, lost?: Mark["lost"]): Mark =>
  ok ? { id, got: of, of } : { id, got: 0, of, ...(lost ? { lost } : {}) };

/** Two marks, one off for each finding, none left after two. */
export const byFindings = (id: string, findings: readonly Finding[], lost: string): Mark => {
  const got = Math.max(0, 2 - findings.length);
  return got === 2
    ? { id, got, of: 2 }
    : { id, got, of: 2, lost: { key: lost, params: { n: findings.length } } };
};

export const rows = (fs: readonly Finding[]) => new Set(fs.flatMap((f) => f.rows ?? [f.rule])).size;

/** Two marks, one off for each, none left after two. */
export const twoLess = (id: string, n: number, lost: string): Mark =>
  n === 0
    ? { id, got: 2, of: 2 }
    : { id, got: Math.max(0, 2 - n), of: 2, lost: { key: lost, params: { n } } };

/** The eight marks for a graph with a line and a slope triangle. */
export function graphMarks(
  f: { plotted: boolean; line: boolean; triangle: boolean; graph: readonly Finding[] },
  rightAxes: boolean,
  axesKey: string,
): Mark[] {
  const ruled = (...ids: string[]) => f.graph.filter((x) => ids.includes(x.rule));
  return !f.plotted
    ? [
        { id: "axes", got: 0, of: 1, lost: { key: "noGraph" } },
        { id: "scale", got: 0, of: 2, lost: { key: "noGraph" } },
        { id: "points", got: 0, of: 2, lost: { key: "noGraph" } },
        { id: "line", got: 0, of: 1, lost: { key: "noGraph" } },
        { id: "triangle", got: 0, of: 2, lost: { key: "noGraph" } },
      ]
    : [
        all("axes", 1, rightAxes, { key: axesKey }),
        byFindings("scale", ruled("graph-scale-small", "graph-off-sheet"), "scale"),
        byFindings("points", ruled("graph-misplotted", "graph-points-missing"), "points"),
        all(
          "line",
          1,
          f.line &&
            ruled("graph-line-slope", "graph-line-unbalanced", "graph-line-mean").length === 0,
          { key: f.line ? "lineFit" : "noLine" },
        ),
        f.triangle
          ? byFindings(
              "triangle",
              ruled("graph-triangle-small", "graph-triangle-off-line", "graph-triangle-on-point"),
              "triangle",
            )
          : { id: "triangle", got: 0, of: 2, lost: { key: "noTriangle" } },
      ];
}

/** Two marks for two precautions the student wrote. */
export const precautionsMark = (n: number): Mark =>
  n >= 2
    ? { id: "precautions", got: 2, of: 2 }
    : { id: "precautions", got: n, of: 2, lost: { key: "precautions", params: { n } } };

/** The sections with their marks added up, and the script's total. */
export function totalled(sections: MarkedSection[]) {
  for (const s of sections) s.got = s.items.reduce((n, i) => n + i.got, 0);
  return {
    sections,
    got: sections.reduce((n, s) => n + s.got, 0),
    of: sections.reduce((n, s) => n + s.of, 0),
  };
}
