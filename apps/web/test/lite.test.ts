import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { benchFrame, chooseLite, isSlow, liteOn, watchLite } from "../src/app/lite";

const gaps = (ms: number, n = 200) => Array.from({ length: n }, () => ms);

describe("a slow screen", () => {
  test("is one that draws fewer than 30 frames a second, most of the time", () => {
    expect(isSlow(gaps(1000 / 60))).toBe(false);
    expect(isSlow(gaps(50))).toBe(true);
    // Some phones saving their battery draw at exactly 30.
    expect(isSlow(gaps(1000 / 30))).toBe(false);
  });
  test("is not one that paused while the page loaded, or was hardly seen", () => {
    expect(isSlow([900, 700, 400, 300, ...gaps(1000 / 60, 150)])).toBe(false);
    expect(isSlow(gaps(100, 10))).toBe(false);
  });
});

describe("Lite mode", () => {
  const was = { window: globalThis.window, navigator: globalThis.navigator };
  const kept = new Map<string, string>();
  const browser = (nav: object, storage = true) => {
    const localStorage = {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => kept.set(k, v),
    };
    const set = (name: string, value: unknown) =>
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    set("navigator", nav);
    set("window", {
      get localStorage() {
        if (!storage) throw new Error("blocked");
        return localStorage;
      },
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      removeEventListener() {},
    });
  };
  beforeEach(() => kept.clear());
  afterEach(() => {
    for (const [name, value] of Object.entries(was))
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  });

  test("comes on by itself for little memory, a slow connection or saved data", () => {
    browser({ deviceMemory: 8, connection: { effectiveType: "4g" } });
    expect(liteOn()).toBe(false);
    for (const nav of [
      { deviceMemory: 2 },
      { connection: { saveData: true } },
      { connection: { effectiveType: "slow-2g" } },
    ]) {
      browser(nav);
      expect(liteOn()).toBe(true);
    }
  });

  test("does what the student chose, whatever the device, and tells the page", () => {
    browser({ deviceMemory: 1 });
    let told = 0;
    const stop = watchLite(() => told++);
    chooseLite(false);
    expect(liteOn()).toBe(false);
    chooseLite(true);
    expect(liteOn()).toBe(true);
    expect(told).toBe(2);
    stop();
  });

  test("keeps the choice for the visit when the browser will not store it", () => {
    browser({ deviceMemory: 8 }, false);
    chooseLite(true);
    expect(liteOn()).toBe(true);
    chooseLite(false);
    expect(liteOn()).toBe(false);
  });

  test("comes on once a bench has moved slowly for five seconds, unless chosen off", () => {
    browser({ deviceMemory: 8 });
    chooseLite(false);
    kept.clear();
    browser({ deviceMemory: 8 });
    // Nothing is chosen on this device now.
    expect(liteOn()).toBe(false);
    let told = 0;
    const stop = watchLite(() => told++);
    for (let i = 0; i < 99; i++) benchFrame(50);
    expect(told).toBe(0);
    benchFrame(50);
    expect(told).toBe(1);
    expect(liteOn()).toBe(true);
    chooseLite(false);
    expect(liteOn()).toBe(false);
    stop();
  });
});
