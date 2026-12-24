import { describe, expect, test } from "bun:test";

import { hintAfter, isRight, pickSecret } from "../src/app/simulations/_screen/puzzle";

describe("Work it out (ADR 0071)", () => {
  test("right is as near as the apparatus can be read, and no nearer", () => {
    expect(isRight(12.5, 13, 0.5)).toBe(true);
    expect(isRight(13.5, 13, 0.5)).toBe(true);
    expect(isRight(12.4, 13, 0.5)).toBe(false);
  });

  test("any value can come up, and never the same one twice running", () => {
    const secrets = [1, 2, 3];
    const seen = new Set<number>();
    for (let c = 0; c <= 1; c += 0.05) {
      expect(pickSecret(secrets, c, 2)).not.toBe(2);
      seen.add(pickSecret(secrets, c));
    }
    expect([...seen].sort()).toEqual(secrets);
    expect(pickSecret([7], 0.4, 7)).toBe(7);
  });

  test("each miss brings the next hint, and then the last one stays", () => {
    expect(hintAfter(["a", "b"], 0)).toBeUndefined();
    expect([1, 2, 3, 9].map((n) => hintAfter(["a", "b"], n))).toEqual(["a", "b", "b", "b"]);
  });
});
