import { describe, expect, test } from "bun:test";

import { RunClock } from "../src/app/simulations/_screen/clock";

describe("a run's clock", () => {
  test("it moves only while it runs, and goes on from where it was paused", () => {
    const c = new RunClock();
    c.advance(1);
    expect([c.mode, c.time]).toEqual(["held", 0]);
    c.go();
    c.advance(0.5);
    c.pause();
    c.advance(1);
    expect([c.mode, c.time]).toEqual(["paused", 0.5]);
    c.go();
    c.advance(0.25);
    expect(c.time).toBe(0.75);
  });

  test("a step moves on and stops, from held, from paused or while running", () => {
    const c = new RunClock();
    c.step(0.02);
    expect([c.mode, c.time]).toEqual(["paused", 0.02]);
    c.go();
    c.step(0.02);
    expect([c.mode, c.time]).toEqual(["paused", 0.04]);
  });

  test("one that ends by itself stops exactly there, and goes again from the start", () => {
    const c = new RunClock();
    c.end = 1;
    c.go();
    c.advance(0.8);
    expect(c.over).toBe(false);
    c.advance(0.8);
    expect([c.mode, c.time, c.over]).toEqual(["paused", 1, true]);
    c.step(0.1);
    expect(c.time).toBe(1);
    c.go();
    expect([c.mode, c.time, c.over]).toEqual(["running", 0, false]);
    c.hold();
    expect(c.over).toBe(false);
  });

  test("held again, it starts from nothing", () => {
    const c = new RunClock();
    c.step(3);
    c.hold();
    c.go();
    expect([c.mode, c.time]).toEqual(["running", 0]);
  });

  test("everyone who hears it is told at once, now and at every moment, until they stop", () => {
    const c = new RunClock();
    const [a, b]: number[][] = [[], []];
    const stop = c.hear(() => a!.push(c.time));
    c.hear(() => b!.push(c.time));
    c.go();
    c.advance(1);
    stop();
    c.advance(1);
    expect(a).toEqual([0, 0, 1]);
    expect(b).toEqual([0, 0, 1, 2]);
  });
});
