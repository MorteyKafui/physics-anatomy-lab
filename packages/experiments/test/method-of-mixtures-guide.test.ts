import { describe, expect, test } from "bun:test";

import {
  decideMixtures,
  decideSolid,
  hasStopped,
  hotSolid,
  initialSolidBench,
  SOLID_READ_EVERY,
  solidGuide,
  solidPeak,
  solidProjection,
  solidThermometer,
  type SolidCommand,
  methodOfMixtures,
  mixturesGuide,
  mixturesPeak,
  mixturesProjection,
  MIXTURES_BENCH_START,
  nextVolume,
  type MixturesBench,
  type MixturesCommand,
} from "../src";

const apply = (b: MixturesBench, c: MixturesCommand): MixturesBench => {
  const d = decideMixtures(b, c);
  if (!d.ok) throw new Error(`refused: ${d.reason}`);
  return d.events.reduce(
    (now, e, i) =>
      mixturesProjection.apply(now, {
        ...e,
        id: `e${i}`,
        attemptId: "a",
        seq: i,
        device: "d",
        at: 0,
      } as never),
    b,
  );
};

describe("the mixtures coach", () => {
  test("the next volume is the first the question asks for that is not read yet", () => {
    expect(nextVolume([])).toBe(40);
    expect(nextVolume([40, 50])).toBe(60);
    expect(nextVolume([...methodOfMixtures.volumes])).toBeUndefined();
  });

  // A beginner who does exactly what the coach says reads every volume at its highest temperature.
  test("following the coach, every run is read once the thermometer has stopped rising", () => {
    let b: MixturesBench = { ...MIXTURES_BENCH_START };
    const read: number[] = [];
    let heated = false;
    let t = 0;
    let taken = false;
    for (let turn = 0; turn < 2000; turn++) {
      const g = mixturesGuide(b, read, { heated, t, taken });
      if (g.next === "done") break;
      if (g.next === "fill-cold") b = apply(b, { type: "fill", vessel: "cold", to: g.volume! });
      else if (g.next === "fill-hot")
        b = apply(b, { type: "fill", vessel: "hot", to: methodOfMixtures.hot.volume });
      else if (g.next === "lid") b = apply(b, { type: "cover", on: true });
      else if (g.next === "stir") b = apply(b, { type: "stir", on: true });
      else if (g.next === "heat") heated = true;
      else if (g.next === "pour") {
        b = apply(b, { type: "pour", after: 2 });
        t = 0;
      } else if (g.next === "wait") t += 1;
      else if (g.next === "take") {
        expect(hasStopped(b, t)).toBe(true);
        expect(mixturesPeak(b).temperature).toBeGreaterThan(methodOfMixtures.room);
        read.push(b.cold!);
        taken = true;
      } else if (g.next === "empty") {
        b = apply(b, { type: "empty" });
        heated = false;
        taken = false;
      }
    }
    expect(read).toEqual([...methodOfMixtures.volumes]);
  });
});

describe("the hot solid's coach", () => {
  test("following it, the run is read every minute and recorded once the reading has fallen", () => {
    const attempt = {
      id: "a",
      experimentId: "x",
      seed: 7,
      mode: "practice",
      startedAt: 0,
    } as never;
    let b = initialSolidBench(attempt);
    const act = (c: SolidCommand) => {
      const d = decideSolid(b, c);
      if (!d.ok) throw new Error(`refused: ${d.reason}`);
      b = d.events.reduce(
        (now, e, i) =>
          solidProjection.apply(now, {
            ...e,
            id: `e${i}`,
            attemptId: "a",
            seq: i,
            device: "d",
            at: 0,
          } as never),
        b,
      );
    };
    let lifted = false;
    let t = 0;
    const reads: { t: number; reading: number }[] = [];
    let taken = false;
    const seen: string[] = [];
    for (let turn = 0; turn < 3000; turn++) {
      const g = solidGuide(b, { lifted, t, reads, taken });
      if (g.next === "done") break;
      if (!seen.includes(g.next)) seen.push(g.next);
      if (g.next === "weigh-empty") act({ type: "weigh", what: "empty" });
      else if (g.next === "fill") act({ type: "fill", to: hotSolid.water });
      else if (g.next === "weigh-filled") act({ type: "weigh", what: "filled" });
      else if (g.next === "weigh-solid") act({ type: "weigh", what: "solid" });
      else if (g.next === "lid") act({ type: "cover", on: true });
      else if (g.next === "stir") act({ type: "stir", on: true });
      else if (g.next === "lift") lifted = true;
      else if (g.next === "put-in") act({ type: "transfer", after: 3, shaken: true, gently: true });
      else if (g.next === "wait") t += 1;
      else if (g.next === "read") reads.push({ t, reading: solidThermometer(b, t) });
      else if (g.next === "take") taken = true;
    }
    expect(taken).toBe(true);
    expect(seen.slice(0, 8)).toEqual([
      "weigh-empty",
      "fill",
      "weigh-filled",
      "weigh-solid",
      "lid",
      "stir",
      "lift",
      "put-in",
    ]);
    // Read every minute, and the highest read is within a reading of the true peak.
    expect(reads.every((r, i) => r.t === (i + 1) * SOLID_READ_EVERY)).toBe(true);
    const highest = Math.max(...reads.map((r) => r.reading));
    expect(solidPeak(b).temperature - highest).toBeLessThan(1);
  });
});
