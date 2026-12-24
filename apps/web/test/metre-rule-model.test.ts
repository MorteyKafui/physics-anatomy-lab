import { describe, expect, test } from "bun:test";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  balanceCurve,
  balanced,
  bluePoint,
  GRAMS,
  INITIAL,
  MARK,
  PIVOT,
  neededFor,
  readingsOf,
  swinging,
  type RuleState,
} from "../src/app/simulations/metre-rule/model";
import { METRE_RULE_SIM } from "../src/app/simulations/metre-rule/sim";
import { RULE_WALK } from "../src/app/simulations/metre-rule/walk";

const found = (id: string, s: RuleState) =>
  METRE_RULE_SIM.prompts.find((p) => p.id === id)!.found(s, [INITIAL], {});
const off = { grams: 0, at: 50 };
const HALF: RuleState = { ...INITIAL, blue: { grams: 50, at: 90 } };
const LEVER: RuleState = {
  ...INITIAL,
  orange: { grams: 200, at: 45.5 },
  blue: { grams: 20, at: 95 },
};
const CENTRE: RuleState = { kind: "weighted", pivot: 60, orange: off, blue: off };
const WEIGH: RuleState = { ...INITIAL, pivot: 40, orange: { grams: 60, at: 20 }, blue: off };

describe("the rule's numbers", () => {
  test("it opens leaning to the left, by twice the blue load's moment", () => {
    const r = readingsOf(INITIAL);
    expect(r.left).toBeCloseTo(0.1 * 9.80665 * 20, 9);
    expect(r.right).toBeCloseTo(r.left / 2, 9);
    expect(r.moments[2]).toBeCloseTo(0, 12);
    expect(balanced(INITIAL)).toBe(false);
  });

  test("the brass plate moves the centre of gravity to a mark you can set", () => {
    expect(readingsOf(INITIAL).centre).toBeCloseTo(50, 9);
    expect(readingsOf({ ...INITIAL, kind: "weighted" }).centre).toBeCloseTo(60, 9);
    expect(balanced(CENTRE)).toBe(true);
    expect(balanced({ ...CENTRE, pivot: 59.9 })).toBe(false);
  });

  test("the curve is where it balances, for any set-up", () => {
    for (const s of [
      INITIAL,
      { ...INITIAL, pivot: 41 },
      { ...INITIAL, kind: "weighted" as const },
    ]) {
      const others = readingsOf(s).moments[0] + readingsOf(s).moments[2];
      const at = s.pivot - Math.sign(others) * neededFor(s, 150);
      const level = { ...s, blue: { grams: 150, at } };
      expect(Math.abs(readingsOf(level).net)).toBeLessThan(1e-9);
      expect(bluePoint(level)[1]).toBeCloseTo(neededFor(s, 150), 9);
      expect(balanceCurve(s).every(([, d]) => d >= 0)).toBe(true);
    }
    // On the side that is down already, no distance helps.
    expect(bluePoint({ ...INITIAL, blue: { grams: 50, at: 20 } })[1]).toBe(0);
  });

  test("the four things to find are where they should be, and only there", () => {
    const all = { half: HALF, lever: LEVER, centre: CENTRE, weigh: WEIGH };
    for (const id of Object.keys(all))
      for (const [of, s] of Object.entries(all))
        expect(found(id, s), `${id} ${of}`).toBe(id === of);
    expect(found("half", INITIAL)).toBe(false);
    expect(METRE_RULE_SIM.prompts[3]!.why(WEIGH, [])).toContain("60 × 20.0 ÷ 10.0, about 120 g");
  });

  test("let alone it comes to rest level, or on a peg", () => {
    for (const [s, end] of [
      [HALF, 0],
      [INITIAL, -10],
    ] as const) {
      const now = swinging(s)({ angle: 0.05, rate: 0 }, 40);
      expect((now.angle * 180) / Math.PI).toBeCloseTo(end, 1);
    }
  });

  test("nothing the controls can do breaks a number", () => {
    for (const kind of ["plain", "weighted"] as const)
      for (const pivot of [PIVOT.min, 50, PIVOT.max])
        for (const grams of [GRAMS.min, GRAMS.max])
          for (const at of [MARK.min, pivot, MARK.max]) {
            const s = { kind, pivot, orange: { grams, at }, blue: { grams, at: 50 } };
            for (const r of METRE_RULE_SIM.readings(s)) expect(r.value).not.toMatch(/NaN|Infinity/);
            for (const g of METRE_RULE_SIM.graphs) {
              expect(g.point(s).every(Number.isFinite)).toBe(true);
              expect(g.line(s).flat().every(Number.isFinite)).toBe(true);
            }
            expect(Number.isFinite(judge(RULE_WALK, s, 12).gap)).toBe(true);
          }
  });

  test("a share link opens on its set-up, and a broken one on the first", () => {
    const s: RuleState = { ...WEIGH, kind: "weighted" };
    const query = new URLSearchParams(METRE_RULE_SIM.encode(s)).toString();
    expect(METRE_RULE_SIM.decode(query, INITIAL)).toEqual(s);
    expect(METRE_RULE_SIM.decode("o=cat&b=_&p=x&rule=gold", INITIAL)).toEqual(INITIAL);
    expect(METRE_RULE_SIM.decode("o=999_-4&p=999", INITIAL)).toMatchObject({
      orange: { grams: 200, at: 1 },
      pivot: 90,
    });
  });

  test("the loads alone give the answer until the knife edge leaves the middle", () => {
    const [near, far] = survey(RULE_WALK, INITIAL).stretches;
    expect([near!.holds, far!.holds]).toEqual([true, false]);
    // 120 g of rule, moved x, asks for 10 g more at 20 cm.
    expect(near!.to).toBeCloseTo((10 * 20) / 120, 2);
    expect(judge(RULE_WALK, INITIAL, 10).full).toBeCloseTo(100 + 60, 6);
    // What it says balances does.
    const s: RuleState = {
      ...INITIAL,
      pivot: 60,
      orange: { grams: 100, at: 40 },
      blue: { grams: 160, at: 80 },
    };
    expect(balanced(s)).toBe(true);
  });
});
