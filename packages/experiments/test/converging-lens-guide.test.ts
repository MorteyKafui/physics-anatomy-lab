import { describe, expect, test } from "bun:test";

import {
  convergingLens,
  decideLensSequence,
  decidePinsSequence,
  initialLensBench,
  initialPinsBench,
  lensGuide,
  lensMoves,
  lensPins,
  nextDistance,
  onScale,
  pinsGuide,
  pinsMoves,
  pinsView,
  screenImage,
  type LensBenchState,
  type PinsBenchState,
} from "../src";

const attempt = (seed: number) =>
  ({ id: "a", experimentId: "x", seed, mode: "practice", startedAt: 0 }) as never;
const isGrid = (m: number) => Math.abs(m * 1000 - Math.round(m * 1000)) < 1e-6;

describe("the lens coach: next distance and the place on the scale", () => {
  test("the next distance is the first the question asks for that is not read yet", () => {
    expect(nextDistance([0.2, 0.25, 0.3], [])).toBe(0.2);
    expect(nextDistance([0.2, 0.25, 0.3], [20, 25.1])).toBe(0.3);
    expect(nextDistance([0.2, 0.25], [20.0, 25.0])).toBeUndefined();
  });

  test("places on the scale are whole millimetres, so the precise control lands on them", () => {
    expect(onScale(0.30049)).toBe(0.3);
    expect(onScale(0.1 + 0.2)).toBe(0.3);
  });

  // A beginner who does exactly what the coach says, for many lenses, finishes every reading
  // with a sharp image, every place on the rule's least count, and no move refused.
  test("following the screen method's coach always ends sharp, on the scale's millimetres", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      let b: LensBenchState = { ...initialLensBench(attempt(seed)), offAxis: 0 };
      const read: number[] = [];
      for (let step = 0; step < 20; step += 1) {
        const g = lensGuide(b, read);
        if (g.next === "done") break;
        expect(isGrid(g.lensTo!)).toBe(true);
        expect(isGrid(g.screenTo!)).toBe(true);
        if (g.next === "take") {
          read.push(Number(((b.lens - b.object) * 100).toFixed(1)));
          continue;
        }
        const { bench } = decideLensSequence(b, lensMoves(b, g.lensTo!, g.screenTo));
        b = bench;
        expect(b.lens).toBeCloseTo(g.lensTo!, 6);
        const image = screenImage(b.world, b);
        expect(image.kind === "image" && image.sharp).toBe(true);
      }
      expect(read.length).toBe(convergingLens.objectDistances.length);
    }
  }, 30_000);

  test("following the two-pin coach always ends with no parallax, on the scale's millimetres", () => {
    for (let seed = 1; seed <= 15; seed += 1) {
      let b: PinsBenchState = { ...initialPinsBench(attempt(seed)), objectTip: 0, eye: 0 };
      const read: number[] = [];
      for (let step = 0; step < 20; step += 1) {
        const g = pinsGuide(b, read);
        if (g.next === "done") break;
        expect(isGrid(g.pinTo!)).toBe(true);
        if (g.next === "take") {
          read.push(Number(((b.lens - b.object) * 100).toFixed(1)));
          continue;
        }
        const { bench } = decidePinsSequence(b, pinsMoves(b, g.lensTo!, g.pinTo));
        b = bench;
        const v = pinsView(b.world, b);
        expect(v.kind === "image" && v.clear).toBe(true);
      }
      expect(read.length).toBe(lensPins.objectDistances.length);
    }
    // Each view through the lens is a golden-section search: slow beside the other checks.
  }, 30_000);

  test("a lens move past the screen moves the screen out of the way first", () => {
    const b: LensBenchState = { ...initialLensBench(attempt(3)), lens: 0.3, screen: 0.45 };
    const { bench } = decideLensSequence(b, lensMoves(b, 0.5, 0.75));
    expect(bench.lens).toBeCloseTo(0.5, 6);
    expect(bench.screen).toBeCloseTo(0.75, 6);
  });
});
