import type { LabEvent } from "@pa/engine";
import { describe, expect, test } from "bun:test";

import {
  convergingLens,
  currentVersion,
  hotSolid,
  lensPins,
  methodOfMixtures,
  ohmsLaw,
  opensToday,
  RELEASES,
  simplePendulum,
  upgradeEvents,
  type Upgrade,
} from "../src";

const event = (kind: string): LabEvent => ({
  id: kind,
  attemptId: "a",
  seq: 1,
  device: "d",
  at: 0,
  kind,
  data: null,
});
const made = (experimentVersion: string) => ({ experimentId: "ohms-law", experimentVersion });
const rename = (to: string, from: string, now: string): Upgrade => ({
  experimentId: "ohms-law",
  to,
  event: (e) => (e.kind === from ? { ...e, kind: now } : e),
});
const upgrades = [rename("1.1.0", "a", "b"), rename("1.10.0", "b", "c"), rename("2.0.0", "c", "d")];
const kinds = (version: string, ...from: string[]) =>
  upgradeEvents(made(version), from.map(event), upgrades).map((e) => e.kind);

test("every experiment has a version, and shows today's", () => {
  const all = [simplePendulum, ohmsLaw, convergingLens, lensPins, methodOfMixtures, hotSolid];
  expect(all.map((e) => e.id).sort()).toEqual(Object.keys(RELEASES).sort() as never);
  for (const e of all) expect(e.version).toBe(currentVersion(e.id));
  expect(() => currentVersion("nothing")).toThrow(RangeError);
});

test("a minor or patch version opens an attempt; another major one does not", () => {
  expect(opensToday("1.0.0", "1.4.2")).toBe(true);
  expect(opensToday("1.0.0", "2.0.0")).toBe(false);
  expect(opensToday("2.0.0", "1.9.0")).toBe(false);
  expect(opensToday("1.0.0", "10.0.0")).toBe(false);
});

describe("upgrading saved events", () => {
  test("goes through every version since, in order, and never past the major one", () => {
    expect(kinds("1.0.0", "a", "z")).toEqual(["c", "z"]);
    // 1.10 is after 1.9, not before it.
    expect(kinds("1.9.0", "a", "b")).toEqual(["a", "c"]);
    expect(kinds("1.10.0", "a", "b", "c")).toEqual(["a", "b", "c"]);
  });

  test("leaves the saved events, and other experiments, as they were", () => {
    const saved = Object.freeze(event("a"));
    expect(upgradeEvents(made("1.0.0"), [saved], upgrades)[0]!.kind).toBe("c");
    expect(saved.kind).toBe("a");
    const other = { experimentId: "converging-lens", experimentVersion: "1.0.0" };
    expect(upgradeEvents(other, [saved], upgrades)).toEqual([saved]);
  });
});
