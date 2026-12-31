import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CORRECT_ASSEMBLY, PENDULUM_PARTS } from "@pa/experiments";

import {
  apartShare,
  BENCH_VIEWBOX,
  lensViewBox,
  Magnifier,
  PENDULUM_ART,
  PendulumBench,
  slotPoint,
  SNAP_RADIUS,
  snapSlot,
} from "../src";

const draw = (angle: number, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(PendulumBench, { angle, stopwatchSeconds: 0, label: "Fig. 1", ...extra }),
  );

/** The bob's body: the circle the figure fills with the accent (pa-bob-body). */
function bobCentre(svg: string) {
  const m = svg.match(/<circle cx="([-\d.e]+)" cy="([-\d.e]+)" r="[\d.]+" class="pa-bob-body"/);
  if (!m) throw new Error("no bob drawn");
  return { x: Number(m[1]), y: Number(m[2]) };
}
const [PX, PY] = PENDULUM_ART.anchors.pivot!;
/** Screen units per metre straight down. */
const DOWN = Math.hypot(...PENDULUM_ART.perMetre.z);

describe("the pendulum bench figure", () => {
  test("at rest, the bob hangs on the mark below the pivot", () => {
    const bob = bobCentre(draw(0));
    expect(bob.x).toBeCloseTo(PX, 6);
    expect(bob.y).toBeCloseTo(PY + 0.8 * DOWN, 6);
  });

  test("a positive angle swings the bob to the right, on a thread of fixed length", () => {
    const angle = (8 * Math.PI) / 180;
    const bob = bobCentre(draw(angle));
    expect(bob.x).toBeGreaterThan(PX);
    // The swing is along the bench edge, seen at an angle: it rises as it swings.
    expect(bob.y).toBeLessThan(PY + 0.8 * DOWN);
  });

  test("is labelled for screen readers and shows a demonstration count when asked", () => {
    expect(draw(0)).toContain('role="img" aria-label="Fig. 1"');
    expect(draw(0, { markLabel: "1" })).toContain(">1</text>");
  });

  test("uses figure tones and theme roles, never its own colours (AGENTS.md rule 3)", () => {
    const svg = draw(0.1);
    expect(svg.match(/#[0-9a-fA-F]{3,6}\b/g)).toBeNull();
  });
});

describe("building on the bench", () => {
  test("an empty bench draws no parts; each placed part appears", () => {
    const empty = draw(0, { assembly: {} });
    expect(empty).toContain('data-part="bench"');
    expect(empty.replaceAll('data-part="bench"', "")).not.toContain("data-part");
    const some = draw(0, { assembly: { base: "bench", rod: "base-socket" } });
    expect(some).toContain('data-part="base"');
    expect(some).toContain('data-part="rod"');
    expect(some).not.toContain('data-part="bob"');
  });

  test("a thread tied round the clamp hangs from the arm, not the cork", () => {
    const wrong = { ...CORRECT_ASSEMBLY, thread: "clamp-arm" as const };
    const bob = bobCentre(draw(0, { assembly: wrong }));
    const [ax, ay] = PENDULUM_ART.anchors.armTie!;
    expect(bob.x).toBeCloseTo(ax, 6);
    expect(bob.y).toBeCloseTo(ay + 0.8 * DOWN, 6);
  });

  test("lights the slots a part can go to", () => {
    const svg = draw(0, { assembly: {}, lit: ["bench", "bench-corner"] });
    expect(svg).toContain('data-bench-slot="bench"');
    expect(svg).toContain('data-bench-slot="bench-corner"');
  });

  test("a dropped part snaps to the nearest open slot within reach, or not at all", () => {
    const cork = slotPoint("cork");
    const arm = slotPoint("clamp-arm");
    const both = ["cork", "clamp-arm"] as const;
    expect(snapSlot({ x: cork.x + 5, y: cork.y + 5 }, both, CORRECT_ASSEMBLY)).toBe("cork");
    expect(snapSlot({ x: arm.x - 3, y: arm.y }, both, CORRECT_ASSEMBLY)).toBe("clamp-arm");
    expect(snapSlot({ x: 20, y: 20 }, both, CORRECT_ASSEMBLY)).toBeUndefined();
    expect(snapSlot({ x: cork.x, y: cork.y + SNAP_RADIUS + 1 }, ["cork"], {})).toBeUndefined();
  });
});

describe("the magnifier", () => {
  test("shows a smaller part of the figure, centred where it is held", () => {
    expect(lensViewBox({ x: 300, y: 141 }, 3, 132)).toBe("278 119 44 44");
  });

  test("redraws the live figure inside a round lens, hidden from screen readers", () => {
    const html = renderToStaticMarkup(
      createElement(Magnifier, {
        at: { x: 210, y: 230 },
        figure: BENCH_VIEWBOX,
        children: (viewBox: string) =>
          createElement(PendulumBench, { angle: 0, stopwatchSeconds: 0, viewBox }),
      }),
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('viewBox="188 208 44 44"');
    expect(html).toMatch(/left:[\d.]+%/);
    expect(html.match(/#[0-9a-fA-F]{3,6}\b/g)).toBeNull();
  });
});

describe("the length of the thread", () => {
  test("is drawn to scale: a 1.000 m pendulum hangs 1.25 times as far as 0.800 m", () => {
    const short = bobCentre(draw(0));
    const long = bobCentre(draw(0, { length: 1 }));
    expect((long.y - PY) / (short.y - PY)).toBeCloseTo(1.25, 9);
  });
});

describe("letters for a labelled figure", () => {
  test("key the parts on the bench, and only those", () => {
    const svg = draw(0, {
      assembly: { base: "bench", rod: "base-socket" },
      letters: { rod: "A", base: "B", bob: "C" },
    });
    expect(svg).toContain('data-letter="rod"');
    expect(svg).toContain('data-letter="base"');
    expect(svg).not.toContain('data-letter="bob"');
  });
});

describe("taken apart", () => {
  test("the part pointed at is lit, whichever it is", () => {
    for (const part of PENDULUM_PARTS)
      expect(draw(0, { apart: 0.55, highlight: part }), part).toMatch(
        new RegExp(`<g data-part="${part}"[^>]*data-lit=""`),
      );
  });

  test("assembled at 0, every assembly fully out at 1, each starting after the one before", () => {
    for (const piece of PENDULUM_ART.apart.order) {
      expect(apartShare(piece, 0)).toBe(0);
      expect(apartShare(piece, 1)).toBe(1);
    }
    const [first, second] = PENDULUM_ART.apart.order;
    expect(apartShare(first!, 0.2)).toBeGreaterThan(apartShare(second!, 0.2));
    expect(apartShare("no-such-part", 0.5)).toBe(0);
  });

  test("the stand lifts out of the base and the base stays where it is", () => {
    const together = draw(0);
    const apart = draw(0, { apart: 1 });
    expect(together).not.toContain("translate(");
    expect(apart).toContain("translate(");
    // The base's items carry no move; the rod's do.
    const baseMoved = /<g data-part="base"[^>]*transform=/.test(apart);
    expect(baseMoved).toBe(false);
    expect(/<g data-part="rod"[^>]*transform="translate/.test(apart)).toBe(true);
  });
});
