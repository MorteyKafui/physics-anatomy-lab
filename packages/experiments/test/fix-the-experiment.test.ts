import { describe, expect, test } from "bun:test";
import { DEFAULT_ENVIRONMENT } from "@pa/instruments";
import { focalLengthFromDistances, gFromPeriod } from "@pa/physics";

import {
  convergingLens,
  FIX_MIN_QUESTIONS,
  FIX_PRACTICALS,
  fixQuestionsFor,
  hotSolid,
  lensPins,
  methodOfMixtures,
  ohmsLaw,
  resultOf,
  shown,
  simplePendulum,
  verdictOf,
} from "../src";

/** The practicals in the lab: every one, and every one added later, must have Fix the experiment. */
const LAB = [
  simplePendulum.id,
  ohmsLaw.id,
  convergingLens.id,
  lensPins.id,
  methodOfMixtures.id,
  hotSolid.id,
];

describe("verdictOf", () => {
  test("explains, wrong way, too small, too big, no effect", () => {
    expect(verdictOf(10, 11, 11.1)).toBe("right");
    expect(verdictOf(10, 11, 9)).toBe("wrong-way");
    expect(verdictOf(10, 11, 10.3)).toBe("too-small");
    expect(verdictOf(10, 11, 12)).toBe("too-big");
    expect(verdictOf(10, 11, 10)).toBe("no-effect");
  });
});

describe("every practical in the lab", () => {
  test.each(LAB)("%s has its questions", (id) => {
    expect(FIX_PRACTICALS).toContain(id);
    expect(fixQuestionsFor(id).length).toBeGreaterThanOrEqual(FIX_MIN_QUESTIONS);
  });
});

describe.each(FIX_PRACTICALS)("%s", (id) => {
  const questions = fixQuestionsFor(id);

  test("question ids are unique across the lab", () => {
    const all = FIX_PRACTICALS.flatMap((p) => fixQuestionsFor(p).map((q) => q.id));
    expect(new Set(all).size).toBe(all.length);
  });

  test.each(questions.map((q) => [q.id, q] as const))("%s", (_, q) => {
    // Four causes, each offered once, the answer among them.
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.cause)).size).toBe(4);
    // Exactly one cause explains the result, and it is the answer.
    const right = q.choices.filter((c) => c.verdict === "right");
    expect(right.map((c) => c.cause)).toEqual([q.answer]);
    // The answer's numbers are the student's.
    expect(right[0]!.tiles).toEqual(q.given);
    // The student's result is visibly wrong: it differs from the right one as shown.
    expect(shown(resultOf(q.given, q.result))).not.toBe(shown(resultOf(q.right, q.result)));
    // Every number is a number.
    for (const t of [...q.given, ...q.right, ...q.choices.flatMap((c) => c.tiles)])
      expect(Number.isFinite(t.value)).toBe(true);
  });
});

describe("the right numbers are the lab's", () => {
  test("pendulum: g from the bench's exact period, within the 8° swing's effect", () => {
    const [q] = fixQuestionsFor(simplePendulum.id);
    const g = resultOf(q!.right).value;
    expect(g).toBeLessThan(DEFAULT_ENVIRONMENT.g);
    expect(g).toBeGreaterThan(DEFAULT_ENVIRONMENT.g * 0.995);
    const [l, t] = q!.right;
    expect(g).toBeCloseTo(gFromPeriod(l!.value, t!.value / simplePendulum.swings), 10);
  });

  test("pendulum: counting from one makes g (20/19)² times too large", () => {
    const [q] = fixQuestionsFor(simplePendulum.id);
    expect(resultOf(q!.given).value / resultOf(q!.right).value).toBeCloseTo((20 / 19) ** 2, 10);
  });

  test("lens: f is the lens's, and far edges add a holder's half-width to u and v", () => {
    const [q] = fixQuestionsFor(convergingLens.id);
    expect(resultOf(q!.right).value).toBeCloseTo(convergingLens.lens.focalLength * 100, 10);
    const [u, v] = q!.right;
    const h = convergingLens.holderHalfWidth;
    expect(resultOf(q!.given).value).toBeCloseTo(
      focalLengthFromDistances(u!.value / 100 + h, v!.value / 100 + h) * 100,
      10,
    );
  });

  test("Ohm's law: E and r are the cell's", () => {
    const [q] = fixQuestionsFor(ohmsLaw.id);
    const [E, r] = q!.right;
    // The voltmeter draws a little current, so the line's E and r sit a hair from the cell's.
    expect(E!.value).toBeCloseTo(ohmsLaw.cell.emf, 2);
    expect(r!.value).toBeCloseTo(ohmsLaw.cell.internalResistance, 2);
  });

  test("water: W is the calorimeter's water equivalent, m c ⁄ c_water", () => {
    const [q] = fixQuestionsFor(methodOfMixtures.id);
    const cal = methodOfMixtures.calorimeter;
    expect(resultOf(q!.right).value).toBeCloseTo(
      (cal.mass * 1000 * cal.specificHeatCapacity) / 4200,
      6,
    );
  });

  test("hot solid: c is the copper's", () => {
    const [q] = fixQuestionsFor(hotSolid.id);
    expect(resultOf(q!.right).value).toBeCloseTo(hotSolid.metals[0].c, 6);
  });
});
