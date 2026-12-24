import { describe, expect, test } from "bun:test";
import { CARD, LETTER, raysOf } from "@pa/apparatus/lenses";
import { rayOnScreen } from "@pa/physics";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  blurCurve,
  blurTop,
  FOCAL,
  focused,
  INITIAL,
  OBJECT,
  OPENING,
  readingsOf,
  SCREEN,
  SHARP,
  type LensState,
} from "../src/app/simulations/lenses/model";
import { happensOf, placeOf, PLACES, putAt } from "../src/app/simulations/lenses/cases";
import { LENS_PUZZLES } from "../src/app/simulations/lenses/puzzles";
import { LENSES } from "../src/app/simulations/lenses/sim";
import { LENS_WALK } from "../src/app/simulations/lenses/walk";

const prompt = (id: string) => LENSES.prompts.find((p) => p.id === id)!;
const found = (id: string, s: LensState) => prompt(id).found(s, [INITIAL], {});

describe("where the slide stands", () => {
  test("every place is reached with every lens, and a real picture then lands on the bench", () => {
    for (const focalLength of FOCAL)
      for (const place of PLACES) {
        // From the far side of the focus, so that every place is a move.
        const object = place === "inside" ? OBJECT.max : OBJECT.min;
        const s = putAt({ ...INITIAL, focalLength, object }, place);
        expect(placeOf(s)).toBe(place);
        expect(s.screen).toBe(INITIAL.screen);
        if (place === "beyond" || place === "twice" || place === "between")
          expect(focused(s), `${focalLength} ${place}`).toBeDefined();
      }
  });

  test("the picture is the size and the way up that each place is known for", () => {
    const at = (place: (typeof PLACES)[number]) => {
      const rows = happensOf(putAt(INITIAL, place)).rows;
      return Object.fromEntries(rows.map((r) => [r.id, r.change ?? r.value]));
    };
    expect(at("beyond")).toMatchObject({ size: "smaller", up: "Upside down" });
    expect(at("twice")).toMatchObject({ size: "the same", up: "Upside down" });
    expect(at("between")).toMatchObject({ size: "larger", up: "Upside down" });
    expect(at("focus")).toMatchObject({ size: "none", up: "none" });
    expect(at("inside")).toMatchObject({ size: "larger", up: "The right way up" });
  });

  test("the sums printed give the numbers printed, for both shapes of lens", () => {
    const number = (text: string) => Number(text.replace("−", "-"));
    for (const focalLength of FOCAL.flatMap((f) => [f, -f]))
      for (let object: number = OBJECT.min; object <= OBJECT.max; object += 0.5) {
        const s = { ...INITIAL, focalLength, object };
        const { formulas } = happensOf(s);
        const worked = (start: string) => formulas.find((f) => f.formula.startsWith(start))?.worked;
        const [, minus, f, u, sum] = worked("1/v")!.match(
          /= (−?)1\/(\d+) − 1\/([\d.]+) = (−?[\d.]+)/,
        )!;
        expect((minus ? -1 : 1) / Number(f) - 1 / Number(u)).toBeCloseTo(number(sum!), 4);
        const [, metres, power] = worked("P")!.match(/1 ÷ \(?(−?[\d.]+)\)? = (−?[\d.]+) D/)!;
        expect(Math.abs(1 / number(metres!) - number(power!))).toBeLessThan(0.051);
        const { image } = readingsOf(s);
        if (image === undefined) {
          expect(worked("m")).toBeUndefined();
          continue;
        }
        const v = number(worked("1/v")!.match(/v = (−?[\d.]+) cm/)![1]!);
        expect(Math.abs(v - image)).toBeLessThan(0.051);
        const [, top, below, times] = worked("m")!.match(/([\d.]+) ÷ ([\d.]+) = ([\d.]+)/)!;
        expect(Math.abs(Number(top) / Number(below) - Number(times))).toBeLessThan(0.02);
      }
  });

  test("a diverging lens: smaller, upright and never on a screen, wherever the slide stands", () => {
    for (const f of FOCAL)
      for (const place of PLACES) {
        const s = putAt({ ...INITIAL, focalLength: -f }, place);
        expect(s.focalLength).toBeLessThan(0);
        expect(placeOf(s)).toBe(place);
        const rows = Object.fromEntries(happensOf(s).rows.map((r) => [r.id, r.change ?? r.value]));
        expect(rows).toMatchObject({ size: "smaller", up: "The right way up" });
        expect(rows.kind).toContain("Virtual");
        expect(focused(s)).toBeUndefined();
        for (const r of LENSES.readings(s)) expect(r.value).not.toMatch(/NaN|undefined|Infinity/);
        for (const g of LENSES.graphs) {
          expect(g.label(s) + g.caption(s)).not.toMatch(/NaN|undefined|Infinity|\{/);
          for (const [x, y] of g.line(s)) expect(Number.isFinite(x + y)).toBe(true);
          expect(g.point(s).every(Number.isFinite)).toBe(true);
          if (g.id === "blur") expect(g.point(s)[1]).toBeLessThanOrEqual(blurTop(s));
        }
        const query = new URLSearchParams(LENSES.encode(s)).toString();
        expect(LENSES.same(LENSES.decode(query, INITIAL), s)).toBe(true);
      }
    const away = { ...INITIAL, focalLength: -15 };
    expect(prompt("thin").found({ ...away, object: 35 }, [INITIAL, away], {})).toBe(true);
    expect(prompt("thin").found({ ...away, object: 30 }, [INITIAL, away], {})).toBe(false);
    expect(found("none", { ...away, object: 5 })).toBe(false);
  });

  test("the three drawn rays leave the letter's top and all point to the picture", () => {
    for (const focalLength of [15, -15])
      for (const object of [9, 25, 38]) {
        const s = { ...INITIAL, focalLength, object };
        const image = readingsOf(s).image!;
        const rays = raysOf(s, 54, true);
        expect(rays.length).toBeGreaterThanOrEqual(2);
        for (const r of rays) {
          const there = r.lens + ((r.lands - r.lens) / 54) * image;
          expect(there).toBeCloseTo((-image / object) * LETTER.half, 9);
        }
      }
  });

  test("a diverging lens has an edge too: light through its rim misses the focus the other way", () => {
    for (const f of FOCAL) {
      const { effects, formula, full } = LENS_WALK.at({ ...INITIAL, focalLength: -f }, 3.9);
      expect(formula).toBe(-f);
      expect(full).toBeGreaterThan(formula);
      expect(effects[0]!.size).toBeGreaterThan(1);
      expect(effects[0]!.words()).toContain("too near");
    }
  });
});

describe("the lenses' puzzles", () => {
  test("any sharp picture gives the unmarked lens to within what counts as right", () => {
    const [p] = LENS_PUZZLES;
    if (p?.kind !== "hidden") throw new Error("the unmarked lens comes first");
    for (const f of p.secrets) {
      expect(FOCAL).not.toContain(f as (typeof FOCAL)[number]);
      const start = p.start(f);
      expect(readingsOf(start).sharp).toBe(false);
      expect(focused(start)).toBeDefined();
      let tried = 0;
      for (let object = Math.ceil(f) + 1; object <= OBJECT.max; object++)
        for (let screen: number = SCREEN.min; screen <= SCREEN.max; screen += 0.1) {
          const s = { ...start, object, screen };
          if (!readingsOf(s).sharp) continue;
          tried++;
          const worked = (object * screen) / (object + screen);
          expect(Math.abs(worked - f), `f ${f}, u ${object}, v ${screen}`).toBeLessThan(p.within);
        }
      expect(tried).toBeGreaterThan(20);
      // Its own working is right too, wherever the slide was left.
      for (const object of [5, f, 25]) {
        const [, u, v, said] = p
          .why({ ...start, object })
          .match(/, and ([\d.]+) × ([\d.]+) ÷ .* = ([\d.]+) cm/)!;
        expect(Number(said)).toBe(f);
        expect(Math.abs((+u! * +v!) / (+u! + +v!) - f)).toBeLessThan(0.06);
      }
    }
  });

  test("the guess is what the bench then does", () => {
    const p = LENS_PUZZLES[1]!;
    if (p.kind !== "guess") throw new Error("the guess comes second");
    const [from, to] = [p.from, p.to].map(readingsOf);
    expect(from!.sharp && to!.sharp).toBe(true);
    expect(from!.times).toBeCloseTo(1, 9);
    expect(to!.times).toBeGreaterThan(2);
    expect(p.to.screen).toBeGreaterThan(p.from.screen);
  });
});

describe("the lenses' numbers", () => {
  test("a slide 25 cm from a 15 cm lens: the picture is 37.5 cm away and 1.5 times as tall", () => {
    const r = readingsOf(INITIAL);
    expect(r.image).toBeCloseTo(37.5, 12);
    expect(r.times).toBeCloseTo(1.5, 12);
    expect(r.sharp).toBe(false);
    expect(focused(INITIAL)).toBe(37.5);
  });

  test("wherever the picture lands on the bench, the screen's own steps can make it sharp", () => {
    for (const focalLength of FOCAL)
      for (let object: number = OBJECT.min; object <= OBJECT.max; object += 0.5) {
        const s = { ...INITIAL, focalLength, object };
        const screen = focused(s);
        if (screen !== undefined) expect(readingsOf({ ...s, screen }).sharp).toBe(true);
      }
  });

  test("every lens in the box makes a sharp picture somewhere on this bench", () => {
    for (const focalLength of FOCAL)
      expect(focused({ ...INITIAL, focalLength, object: OBJECT.max })).toBeDefined();
  });

  test("at the focus and inside it no picture is sharp anywhere, and nothing is NaN", () => {
    for (const object of [5, 14.9, 15])
      for (const screen of [SCREEN.min, 30, SCREEN.max]) {
        const s = { ...INITIAL, object, screen };
        expect(readingsOf(s).sharp).toBe(false);
        expect(readingsOf(s).times).toBeUndefined();
        for (const r of LENSES.readings(s)) expect(r.value).not.toMatch(/NaN|undefined|Infinity/);
        expect(LENSES.readout(s)).not.toMatch(/NaN|undefined|Infinity/);
        for (const [x, y] of blurCurve(s)) expect(Number.isFinite(x + y)).toBe(true);
      }
  });

  test("the rays drawn are the blur read out: from one point they cover the opening's patch", () => {
    for (const s of [INITIAL, { ...INITIAL, screen: 45, opening: 2 }, { ...INITIAL, object: 10 }]) {
      const at = (h: number) => rayOnScreen(0, h, s.object, s.focalLength, s.screen);
      expect(Math.abs(at(s.opening / 2) - at(-s.opening / 2))).toBeCloseTo(readingsOf(s).blur, 12);
    }
  });

  test("with half the lens covered, rays from the top and the foot of the letter still arrive", () => {
    const s = { ...INITIAL, screen: 37.5, half: true };
    const through = raysOf(s, 54).filter((r) => !r.stopped);
    for (const from of [LETTER.half, -LETTER.half]) {
      const own = through.filter((r) => r.from === from);
      expect(own.length).toBeGreaterThan(1);
      for (const r of own) expect(r.lands).toBeCloseTo(-1.5 * from, 10);
    }
    expect(readingsOf(s).light).toBe(0.5);
    // A ray that misses the card goes on past it.
    const wide = raysOf({ ...INITIAL, object: 5, screen: 50 }, 54);
    for (const r of wide) expect(r.end === 54).toBe(r.end !== 50);
    expect(wide.some((r) => Math.abs(r.lands) > CARD.half)).toBe(true);
  });

  test("the five things to find are where they should be", () => {
    const sharp = { ...INITIAL, screen: 37.5 };
    expect(found("sharp", sharp)).toBe(true);
    expect(found("half", sharp)).toBe(false);
    expect(found("half", { ...sharp, half: true })).toBe(true);
    expect(found("bigger", sharp)).toBe(false);
    expect(found("bigger", { ...INITIAL, object: 22, screen: 47.1 })).toBe(true);
    expect(found("none", { ...INITIAL, object: 15 })).toBe(true);
    expect(found("none", { ...INITIAL, object: 15.1 })).toBe(false);
    expect(found("deep", sharp)).toBe(false);
    expect(found("deep", { ...sharp, opening: OPENING.min })).toBe(true);
    // Its words say what the range is: v (1 ± c/D).
    const { range } = readingsOf({ ...sharp, opening: 0.5 });
    expect(range!.to - range!.from).toBeCloseTo((2 * 37.5 * SHARP) / 0.5, 10);
  });

  test("light through the edge misses the focus by a mark well before the lens is wide open", () => {
    for (const focalLength of FOCAL) {
      const s = { ...INITIAL, focalLength };
      const [near, far] = survey(LENS_WALK, s).stretches;
      expect([near!.holds, far!.holds]).toEqual([true, false]);
      expect(near!.to).toBeGreaterThan(LENS_WALK.start);
    }
    const wide = judge(LENS_WALK, INITIAL, 3.9);
    expect(wide.gap).toBeLessThan(0);
    expect(wide.matters.map((e) => e.id)).toEqual(["round"]);
    expect(wide.safe.map((e) => e.id)).toEqual(["thick"]);
  });
});
