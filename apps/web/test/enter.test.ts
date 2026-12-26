import { expect, test } from "bun:test";
import type { KeyboardEvent } from "react";

import { finishing } from "../src/app/enter";

const press = (key: string, isComposing = false, keyCode = 13) =>
  finishing({ key, keyCode, nativeEvent: { isComposing } } as unknown as KeyboardEvent);

test("Enter finishes, unless it is accepting a word being composed", () => {
  expect(press("Enter")).toBe(true);
  expect(press("a")).toBe(false);
  expect(press("Enter", true, 229)).toBe(false);
  // Safari says it has stopped composing, and still gives the key this number.
  expect(press("Enter", false, 229)).toBe(false);
});
