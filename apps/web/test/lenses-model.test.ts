import { describe, expect, test } from "bun:test";
import { CARD, LETTER, raysOf } from "@pa/apparatus/lenses";
import { rayOnScreen } from "@pa/physics";

import { judge, survey } from "../src/app/simulations/_screen/walk";
import {
  blurCurve,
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

  test("the sums printed give the numbers printed", () => {
    for (const focalLength of FOCAL)
      for (let object: number = OBJECT.min; object <= OBJECT.max; object += 0.7) {
        const s = { ...INITIAL, focalLength, object: Number(object.toFixed(1)) };
        const [v, m] = happensOf(s).formulas;
        const [, f, u, sum] = v.worked.match(/1\/(\d+) − 1\/([\d.]+) = (−?[\d.]+)/)!;
        const said = Number(sum!.replace("−", "-"));
        expect(1 / Number(f) - 1 / Number(u)).toBeCloseTo(said, 4);
        if (!m) continue;
        const image = Number(v.worked.match(/v = (−?[\d.]+) cm/)![1]!.replace("−", "-"));
        expect(Math.abs(image - readingsOf(s).image!)).toBeLessThan(0.051);
        const [, top, below, times] = m.worked.match(/([\d.]+) ÷ ([\d.]+) = ([\d.]+)/)!;
        expect(Math.abs(Number(top) / Number(below) - Number(times))).toBeLessThan(0.02);
      }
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
