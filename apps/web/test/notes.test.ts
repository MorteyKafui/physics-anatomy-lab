import { tableUncertainties, type DesignColumn, type TableDesign } from "@pa/analysis";
import type { Attempt, LabEvent } from "@pa/engine";
import "@pa/i18n/converging-lens";
import "@pa/i18n/method-of-mixtures";
import "@pa/i18n/method-of-mixtures-solid";
import "@pa/i18n/ohms-law";
import { describe, expect, test } from "bun:test";

import { CATALOGUE } from "../src/app/experiments/catalogue";
import { notesFor } from "../src/app/lab/notes/build";
import type { ExperimentNotes, Note } from "../src/app/lab/notes/types";
import type { ReportContent } from "../src/app/lab/report/content";
import type { ReportFacts } from "../src/app/lab/report/shared";

// Your notes (ADR 0059): every number in them comes from the student's own table and graph.

const attempt = (experimentId: string) =>
  ({
    id: "a",
    experimentId,
    experimentVersion: 1,
    seed: 7,
    mode: "practice",
    createdAt: 1_760_000_000_000,
  }) as unknown as Attempt;

/** Nothing left unfilled, and the visitor's word for it is "experiment". */
const wellSaid = (notes: Note[]) => {
  for (const n of notes)
    for (const line of [n.title, ...n.text, n.figure ?? "", n.small ?? "", ...(n.list ?? [])]) {
      expect(line, n.id).not.toMatch(/\{\w+\}|undefined|NaN|Infinity/);
      expect(line, n.id).not.toMatch(/practical/i);
    }
};

describe.each(CATALOGUE.map((e) => e.id))("%s", (id) => {
  test("has its notes, and says there is no result while there is none", async () => {
    const { notes } = (await import(`../src/app/lab/notes/${id}`)) as { notes: ExperimentNotes };
    expect(notes.id).toBe(id);
    const made = notesFor(notes, attempt(id), [] as LabEvent[]);
    expect(made.notes[0]).toMatchObject({ id: "result", title: "No result yet" });
    expect(made.conclusion).toBe("");
    wellSaid(made.notes);
  });
});

const x: DesignColumn = {
  id: "x",
  symbol: "x",
  kind: "length",
  unit: "cm",
  role: "given",
  leastCount: { value: 0.1, unit: "cm" },
};
const y: DesignColumn = {
  id: "y",
  symbol: "y",
  kind: "length",
  unit: "cm",
  role: "measured",
  leastCount: { value: 0.1, unit: "cm" },
};

/** An experiment whose student took these readings, on paper with 2 cm for 10 cm of y. */
function run(readings: [number, number][], more: Partial<ReportFacts> = {}, curve = false) {
  const worked: TableDesign = {
    columns: [x, y],
    rows: readings.map(([a, b], i) => ({
      id: `r${i}`,
      cells: { x: a.toFixed(1), y: b.toFixed(1) },
    })),
  };
  const facts: ReportFacts = {
    conclusion: "The slope was found to be 2.",
    rightGraph: true,
    results: [{ symbol: "m", text: "2.00", quoted: "2.00 ± 0.05" }],
    worked,
    uncertainties: tableUncertainties(worked),
    columns: { x: "x", y: "y" },
    sheet: { x: { column: "x", per2cm: 10, start: 0 }, y: { column: "y", per2cm: 10, start: 0 } },
    mistakes: [],
    ...more,
  };
  const { notes } = notesFor(
    { id: "test", curve, report: () => ({ facts }) as ReportContent },
    attempt("test"),
    [],
  );
  wellSaid(notes);
  return (id: string) => notes.find((n) => n.id === id);
}

const straight: [number, number][] = [
  [10, 20],
  [20, 40],
  [30, 60],
  [40, 80],
  [50, 100],
];
const slipped = straight.map(([a, b]) => [a, a === 30 ? b + 5 : b] as [number, number]);

describe("the reading worth taking again", () => {
  test("is the one out of line: where it is, how far in small squares, and a way back to it", () => {
    // 5 cm high, and the line rises by a fifth of it: 4 cm, four small squares of 1 cm.
    const again = run(slipped)("again")!;
    expect(again.title).toBe("One reading is worth taking again");
    expect(again.text[0]).toContain("At x = 30.0 cm the cross is 4 small squares above");
    expect(again.figure).toBe("30.0 cm");
    expect(again.go).toEqual({ step: "measure", label: "Take it again" });
  });

  test("is none of them when every point is close to the line", () => {
    const fine = run(straight)("again")!;
    expect(fine.title).toBe("Every point sits close to your line");
    expect(fine.text[0]).toContain("less than one small square");
  });

  test("two readings cannot show one out of line, so more are asked for", () => {
    const notes = run(straight.slice(0, 2), {
      results: [{ symbol: "m", text: "2.00", quoted: undefined }],
    });
    expect(notes("again")!.title).toBe("More readings would tell you more");
    expect(notes("result")!.text.join(" ")).toContain("two points");
    expect(notes("good")).toBeUndefined();
  });

  test("a curve is not judged by its distance from a line", () => {
    expect(run(slipped, {}, true)("again")!.title).toBe("One run gives one value of m");
  });
});

describe("what helped and what cost accuracy", () => {
  test("readings spread out are praised with what one slip would do, and half the space doubles it", () => {
    // One square of 1 cm at an end: 20 ÷ 1000 of it on the slope, which is 2: 1%.
    const good = run(straight)("good")!;
    expect(good.figure).toBe("1.0%");
    expect(good.small).toBe("not 2.0%");
  });

  test("readings close together are a cost, with a way back", () => {
    const close = run([
      [10, 20],
      [11, 22],
      [12, 24],
    ]);
    expect(close("good")).toBeUndefined();
    expect(close("close")!.go!.step).toBe("measure");
  });

  test("the least certain reading is the smallest one, with its own ±", () => {
    // ± 0.05 cm in 10.0 cm.
    const certain = run(straight)("certain")!;
    expect(certain.title).toBe("x was your least certain reading");
    expect(certain.figure).toBe("± 0.05 cm");
    expect(certain.small).toBe("0.5% of 10.0 cm");
  });

  test("mistakes still in the result come with the way back; ones put right are listed", () => {
    const mistake = (key: string, stillIn: boolean) => ({
      rule: key,
      skill: "graph" as const,
      key,
      params: { above: 4, below: 1, percent: 20 },
      stillIn,
    });
    const notes = run(straight, {
      mistakes: [mistake("graph.lineUnbalanced", true), mistake("graph.triangleSmall", false)],
    });
    expect(notes("mistake-graph.lineUnbalanced")!.go).toEqual({
      step: "plot",
      label: "Go back to Plot",
    });
    expect(notes("right")!.list).toHaveLength(1);
  });
});

describe("the result beside the accepted value", () => {
  const accepted = (off: number, readings = straight) =>
    run(readings, { accepted: { text: "9.79 m s⁻²", off, allowed: 1.2 } })("result")!.text[0];
  test("inside what the readings allow, it is as good as they can give", () => {
    expect(accepted(0.6)).toContain("Yours is 0.6% away");
    expect(accepted(0.6)).toContain("as close as they can be expected");
  });
  test("outside it, with a point out of line, the notes below say what to look at", () => {
    expect(accepted(4, slipped)).toContain("something else moved it too");
  });
  test("outside it with every point in line, the slip is the same in every reading", () => {
    expect(accepted(4)).toContain("moved every reading the same way");
  });
  test("the other graph gives no result, and the way back is to Plot", () => {
    const result = run(straight, { rightGraph: false })("result")!;
    expect(result.go!.step).toBe("plot");
  });
});

describe("timing many swings", () => {
  const timed = (count: number) => {
    const at = 1_760_000_000_000;
    const kinds: [string, unknown][] = [
      ["step.complete", { step: "introduction" }],
      ["step.go-to", { step: "build" }],
      ["step.complete", { step: "build" }],
      ["step.go-to", { step: "measure" }],
      ["reading.record", { id: "a", data: { t: 25.4, l: 0.4, count, countedFromOne: false } }],
      ["reading.record", { id: "b", data: { t: 40.1, l: 1, count, countedFromOne: false } }],
    ];
    return kinds.map(([kind, data], seq) => ({
      id: String(seq),
      attemptId: "a",
      device: "d",
      seq,
      at: at + seq,
      kind,
      data,
    })) as unknown as LabEvent[];
  };
  const good = async (count: number) => {
    const { notes } = (await import("../src/app/lab/notes/simple-pendulum")) as {
      notes: ExperimentNotes;
    };
    return notes.good!(attempt("simple-pendulum"), timed(count), {} as ReportFacts);
  };

  test("shares one slip among them: said of the shortest timing, where it matters most", async () => {
    // 0.1 s in 25.4 s; in one swing of it, twenty times as much.
    const note = (await good(20))!;
    expect(note.figure).toBe("0.4%");
    expect(note.small).toBe("not 7.9%");
    expect(note.text[0]).toContain("l = 0.400 m");
  });
  test("is not praised in a timing that did not count them all", async () => {
    expect(await good(12)).toBeUndefined();
  });
});
