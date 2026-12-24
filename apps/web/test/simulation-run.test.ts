import { describe, expect, test } from "bun:test";

import { RunClock } from "../src/app/simulations/_screen/clock";
import { readOff } from "../src/app/simulations/_screen/track-read";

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

  test("it goes back to any moment and stops there, and what was drawn stays drawn", () => {
    const c = new RunClock();
    c.end = 2;
    c.go();
    c.advance(1.5);
    c.seek(0.4);
    expect([c.mode, c.time, c.reached]).toEqual(["paused", 0.4, 1.5]);
    c.step(-0.1);
    expect(c.time).toBeCloseTo(0.3, 12);
    // No further back than letting go, nor on than the end.
    c.step(-5);
    expect(c.time).toBe(0);
    c.seek(9);
    expect([c.time, c.over]).toEqual([2, true]);
    // From the middle it goes on; from the end, or held, afresh.
    c.seek(1);
    c.go();
    expect(c.time).toBe(1);
    c.hold();
    expect(c.reached).toBe(0);
    c.seek(0.7);
    expect([c.mode, c.time, c.reached]).toEqual(["paused", 0.7, 0.7]);
  });

  test("time passes as it runs and steps on, not as a visitor looks along the graph", () => {
    const c = new RunClock();
    c.end = 1;
    c.go();
    c.advance(0.6);
    c.seek(0.1);
    c.seek(0.9);
    c.step(-0.4);
    expect(c.passed).toBeCloseTo(0.6, 12);
    c.step(0.1);
    c.go();
    c.advance(5);
    // 0.6, then 0.1, then the 0.4 left to its end.
    expect(c.passed).toBeCloseTo(1.1, 12);
    c.hold();
    expect(c.passed).toBeCloseTo(1.1, 12);
  });

  test("a value is read off to three figures, and next to nothing is nothing", () => {
    expect(readOff(-2.3456, [-6, 6])).toBe("−2.35");
    expect(readOff(1e-9, [-6, 6])).toBe("0");
    expect(readOff(0.01234, [0, 0.02])).toBe("0.0123");
    expect(readOff(Number.NaN, [0, 1])).toBe("–");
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

describe("the page of the graph a run is on", () => {
  test("a run that stops at the right-hand edge stays on the page it was drawn on", () => {
    const clock = new RunClock();
    clock.end = 4.58;
    clock.go();
    expect(clock.page(4.58)).toBe(0);
    clock.advance(10);
    expect(clock.over).toBe(true);
    expect(clock.page(4.58)).toBe(0);
    // Longer than a page: it stops part of the way along its last one, or at that one's edge.
    expect(clock.page(4)).toBe(1);
    expect(clock.page(2.29)).toBe(1);
  });

  test("one that goes on turns the page as it reaches the edge", () => {
    const clock = new RunClock();
    clock.go();
    clock.advance(4);
    expect(clock.page(4)).toBe(1);
    clock.seek(3.9);
    expect(clock.page(4)).toBe(0);
  });
});
