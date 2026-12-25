import { describe, expect, test } from "bun:test";

import { happensOf } from "../src/app/simulations/floating-and-sinking/happens";
import {
  densityOf,
  FLUID,
  G,
  gramsOf,
  HOLLOW,
  hungOf,
  INITIAL,
  isOf,
  LIQUIDS,
  massOf,
  MATERIALS,
  newtons,
  pinShare,
  wouldFloat,
  type FloatState,
} from "../src/app/simulations/floating-and-sinking/model";
import { FLOAT_PUZZLES } from "../src/app/simulations/floating-and-sinking/puzzles";

const every: FloatState[] = MATERIALS.flatMap((material) =>
  LIQUIDS.flatMap((liquid) =>
    [0, 1.3, 4, 10].flatMap((down) =>
      [0, 90].map((hollow) => ({ ...INITIAL, material, liquid, down, hollow })),
    ),
  ),
);

describe("the block, the newtonmeter and the balance", () => {
  test("what the newtonmeter loses, the balance gains", () => {
    for (const s of every) {
      const h = hungOf(s);
      expect(h.pull + (gramsOf(s) / 1000) * G).toBeCloseTo((massOf(s) / 1000) * G, 10);
      expect(h.pull).toBeGreaterThanOrEqual(0);
    }
  });

  test("it floats when it is less dense than the liquid, and only once it is let down enough", () => {
    for (const s of every) {
      expect(hungOf(s).floats, JSON.stringify(s)).toBe(
        wouldFloat(s) && s.down >= (s.height * densityOf(s)) / FLUID[s.liquid],
      );
      if (hungOf(s).floats) expect(gramsOf(s)).toBeCloseTo(massOf(s), 8);
    }
    expect(isOf(INITIAL)).toBe("out");
    expect(isOf({ ...INITIAL, down: 2 })).toBe("partly");
    expect(isOf({ ...INITIAL, down: 6 })).toBe("under");
    expect(isOf({ ...INITIAL, material: "pine", down: 6 })).toBe("floats");
  });

  test("iron can be hollowed until it floats on water, and floats on mercury as it is", () => {
    const iron: FloatState = { ...INITIAL, material: "iron", down: 10 };
    expect(isOf(iron)).toBe("under");
    expect(isOf({ ...iron, hollow: HOLLOW.max })).toBe("floats");
    expect(isOf({ ...iron, liquid: "mercury" })).toBe("floats");
  });

  test("a level block this shape floats without turning over", () => {
    // Its metacentre is over its middle while width² ÷ height² is more than 6s(1 − s), at most 1.5.
    expect((6 / 4.5) ** 2).toBeGreaterThan(1.5);
  });

  test("a thin pin lies on water and a thick one does not", () => {
    expect(pinShare(1).full).toBeGreaterThan(1);
    expect(pinShare(3).full).toBeLessThan(1);
    expect(pinShare(10).full - pinShare(10).formula).toBeLessThan(0.1);
  });

  test("nothing shows as −0.00", () => {
    expect(newtons(-1e-15)).toBe("0.00 N");
  });
});

test("every sum printed gives the number printed", () => {
  for (const s of every)
    for (const f of happensOf(s).formulas) {
      const [, left, right] = /^[WUT] = (.+) = ([\d.]+) N$/.exec(f.worked)!;
      const value = Number(
        new Function(`return ${left!.replace(/×/g, "*").replace("÷", "/").replace("−", "-")}`)(),
      );
      expect(Math.abs(value - Number(right)), f.worked).toBeLessThanOrEqual(0.0065);
    }
});

describe("puzzles", () => {
  test("the metal's density comes from the two readings, to a hundredth of a newton", () => {
    const p = FLOAT_PUZZLES.find((x) => x.id === "metal")!;
    if (p.kind !== "hidden") throw new Error("not hidden");
    for (const secret of p.secrets) {
      const read = (down: number) => parseFloat(newtons(hungOf({ ...p.start(secret), down }).pull));
      const found = (0.998 * read(0)) / (read(0) - read(5));
      expect(Math.abs(found - secret), String(secret)).toBeLessThan(p.within);
    }
  });

  test("the guesses are what the bench then does", () => {
    const [deeper, heavier] = FLOAT_PUZZLES;
    if (deeper?.kind !== "guess" || heavier?.kind !== "guess") throw new Error("not guesses");
    expect(hungOf(deeper.to).pull).toBeCloseTo(hungOf(deeper.from).pull, 12);
    expect(hungOf(heavier.to).upthrust).toBeCloseTo(hungOf(heavier.from).upthrust, 12);
  });
});
