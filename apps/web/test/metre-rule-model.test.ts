import { describe, expect, test } from "bun:test";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf } from "../src/app/simulations/metre-rule/happens";
import {
  balanceCurve,
  balanced,
  bluePoint,
  COLOURS,
  distanceOf,
  G,
  GRAMS,
  INITIAL,
  MARK,
  PIVOT,
  neededFor,
  readingsOf,
  swinging,
  wouldBalance,
  type RuleState,
} from "../src/app/simulations/metre-rule/model";
import { RULE_PUZZLES } from "../src/app/simulations/metre-rule/puzzles";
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
const CENTRE: RuleState = { ...INITIAL, kind: "weighted", pivot: 60, orange: off, blue: off };
const WEIGH: RuleState = { ...INITIAL, pivot: 40, orange: { grams: 60, at: 20 }, blue: off };
const THREE: RuleState = {
  ...INITIAL,
  orange: { grams: 120, at: 20 },
  blue: { grams: 60, at: 70 },
  green: { grams: 60, at: 90 },
};

describe("the rule's numbers", () => {
  test("it opens leaning to the left, by twice the blue load's moment", () => {
    const r = readingsOf(INITIAL);
    expect(r.left).toBeCloseTo(0.1 * 9.80665 * 20, 9);
    expect(r.right).toBeCloseTo(r.left / 2, 9);
    expect(r.own.moment).toBeCloseTo(0, 12);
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
      { ...INITIAL, green: { grams: 40, at: 65 } },
    ]) {
      const { moments, own } = readingsOf(s);
      const others = moments[0] + moments[2] + own.moment;
      const at = s.pivot - Math.sign(others) * neededFor(s, 150);
      const level = { ...s, blue: { grams: 150, at } };
      expect(Math.abs(readingsOf(level).net)).toBeLessThan(1e-9);
      expect(bluePoint(level)[1]).toBeCloseTo(neededFor(s, 150), 9);
      expect(balanceCurve(s).every(([, d]) => d >= 0)).toBe(true);
    }
    // On the side that is down already, no distance helps.
    expect(bluePoint({ ...INITIAL, blue: { grams: 50, at: 20 } })[1]).toBe(0);
  });

  test("the five things to find are where they should be, and only there", () => {
    const all = { half: HALF, lever: LEVER, centre: CENTRE, weigh: WEIGH, three: THREE };
    for (const id of Object.keys(all))
      for (const [of, s] of Object.entries(all))
        expect(found(id, s), `${id} ${of}`).toBe(id === of);
    expect(found("half", INITIAL)).toBe(false);
    // On its props anything lies level, and nothing is found by it.
    for (const [id, s] of Object.entries(all)) expect(found(id, { ...s, held: true })).toBe(false);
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
            const s = {
              ...INITIAL,
              kind,
              pivot,
              orange: { grams, at },
              blue: { grams, at: 50 },
              green: { grams, at: 99 },
            };
            for (const r of METRE_RULE_SIM.readings(s)) expect(r.value).not.toMatch(/NaN|Infinity/);
            for (const g of METRE_RULE_SIM.graphs) {
              expect(g.point(s).every(Number.isFinite)).toBe(true);
              expect(g.line(s).flat().every(Number.isFinite)).toBe(true);
            }
            expect(Number.isFinite(judge(RULE_WALK, s, 12).gap)).toBe(true);
          }
  });

  test("a share link opens on its set-up, and a broken one on the first", () => {
    const s: RuleState = {
      ...WEIGH,
      kind: "weighted",
      green: { grams: 30, at: 44.5 },
      held: true,
    };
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

/** Works a printed sum out again. */
const work = (sum: string) =>
  Number(new Function(`return ${sum.replace(/×/g, "*").replace(/÷/g, "/")}`)());

describe("what happens", () => {
  const setups: RuleState[] = (["plain", "weighted"] as const).flatMap((kind) =>
    [10, 37.4, 50, 60, 90].flatMap((pivot) =>
      [0, 70, 200].flatMap((orange) =>
        [0, 50, 110].flatMap((blue) =>
          [0, 30].flatMap((green) =>
            [false, true].map((held) => ({
              ...INITIAL,
              kind,
              pivot,
              orange: { grams: orange, at: 22.5 },
              blue: { grams: blue, at: 81.3 },
              green: { grams: green, at: 60 },
              held,
            })),
          ),
        ),
      ),
    ),
  );

  test("both sides' printed sums come to what is printed, and to the readings", () => {
    let sums = 0;
    for (const s of [...setups, HALF, LEVER, CENTRE, WEIGH, THREE]) {
      const h = happensOf(s);
      const r = readingsOf(s);
      expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]|ru\./);
      const [weight, left, right] = h.formulas as [
        (typeof h.formulas)[0],
        (typeof h.formulas)[0],
        (typeof h.formulas)[0],
      ];
      const [, sum, newtons] = weight.worked.split(" = ") as [string, string, string];
      expect(Math.abs(work(sum) - parseFloat(newtons))).toBeLessThan(5.1e-4);
      for (const [f, truth] of [
        [left, r.left],
        [right, r.right],
      ] as const) {
        const [side, answer] = f.worked.split(" = ") as [string, string];
        const said = parseFloat(answer);
        expect(Math.abs(work(side) - said), f.worked).toBeLessThanOrEqual(0.0500001);
        expect(Math.abs(said - truth), `${f.worked} is ${truth}`).toBeLessThan(0.06 + truth * 1e-3);
        // A letter pair in the formula for each product in the sum.
        expect(f.formula.split("×").length).toBe(side.split("×").length);
        sums++;
      }
      // Balanced, the two sides are printed the same.
      if (wouldBalance(s)) expect(Math.abs(r.net)).toBeLessThan(0.6);
    }
    expect(sums).toBe((setups.length + 5) * 2);
  });

  test("held level, it says neither which way it leans nor that it balances", () => {
    for (const s of [INITIAL, HALF, THREE]) {
      const held = { ...s, held: true };
      expect(METRE_RULE_SIM.watch(held).value).toBe("?");
      const said = `${happensOf(held).title} ${METRE_RULE_SIM.watch(held).unit}`;
      expect(said).not.toMatch(/balances|More turning/);
      expect(METRE_RULE_SIM.readings(held)[0]!.value).toBe("It is held level");
    }
  });
});

describe("the puzzles", () => {
  test("let go, the rule does what the right answer says", () => {
    const guesses = RULE_PUZZLES.filter((p) => p.kind === "guess");
    expect(guesses.map((p) => p.right)).toEqual(["right", "level", "right"]);
    for (const p of guesses) {
      if (p.kind !== "guess") continue;
      expect([p.from.held, p.to.held]).toEqual([true, false]);
      const now = swinging(p.to)({ angle: 0, rate: 0 }, 40).angle;
      const did = Math.abs(now) < 0.01 ? "level" : now > 0 ? "right" : "left";
      expect(did, p.id).toBe(p.right);
    }
  });

  test("balanced to a millimetre against the orange load, the unmarked one is weighed", () => {
    const load = RULE_PUZZLES.at(-1)!;
    if (load.kind !== "hidden") throw new Error("the last is the unmarked load");
    for (const secret of load.secrets) {
      const s = load.start(secret);
      expect(s.unmarked).toBe(true);
      const at = 50 + neededFor(s, secret);
      for (const off of [-0.1, 0, 0.1]) {
        const there = { ...s, blue: { grams: secret, at: Math.round((at + off) * 10) / 10 } };
        const m = (s.orange.grams * distanceOf(s, s.orange)) / distanceOf(there, there.blue);
        expect(isRight(Math.round(m), secret, load.within), `${m} for ${secret}`).toBe(true);
      }
      // Far enough off to be wrong, the rule no longer lies level, so nobody is misled.
      const wrong = { ...s, blue: { grams: secret, at: at + 2 } };
      expect(wouldBalance(wrong)).toBe(false);
    }
    expect(G).toBeCloseTo(9.80665, 9);
    expect(COLOURS).toHaveLength(3);
  });
});
