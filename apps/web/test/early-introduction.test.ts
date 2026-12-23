import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { introductionOf } from "../src/app/lab/introduction/use-introduction";

// On a first visit the Introduction is asked for with the lab's code, not after the attempt opens.
const kept = new Map<string, string>();
const g = globalThis as unknown as Record<string, unknown>;
const before = { window: g.window, localStorage: g.localStorage };

beforeEach(() => {
  kept.clear();
  g.window = {};
  g.localStorage = { getItem: (k: string) => kept.get(k) ?? null };
});
afterEach(() => {
  for (const [k, v] of Object.entries(before)) {
    if (v === undefined) delete g[k];
    else g[k] = v;
  }
});

/** A load that counts how often it is asked, and fails the first `fails` times. */
function counted(fails = 0) {
  const count = { n: 0 };
  const load = async () => {
    count.n += 1;
    if (count.n <= fails) throw new Error("no connection");
    return { introduction: { id: count.n } } as never;
  };
  return { count, load };
}

describe("an experiment's Introduction", () => {
  test("is asked for at once on a first visit, and once only", async () => {
    const { count, load } = counted();
    const get = introductionOf("ohms-law", load);
    expect(count.n).toBe(1);
    expect(await get()).toBe(await get());
    expect(count.n).toBe(1);
  });

  test("waits for its step when there is an attempt already", async () => {
    kept.set("pa:attempt:ohms-law", "a1");
    const { count, load } = counted();
    const get = introductionOf("ohms-law", load);
    expect(count.n).toBe(0);
    await get();
    expect(count.n).toBe(1);
  });

  test("is asked for again after a load that failed", async () => {
    const { count, load } = counted(1);
    const get = introductionOf("ohms-law", load);
    await Bun.sleep(0);
    await get();
    expect(count.n).toBe(2);
  });

  test("is not asked for on the server", () => {
    delete g.window;
    const { count, load } = counted();
    introductionOf("ohms-law", load);
    expect(count.n).toBe(0);
  });
});
