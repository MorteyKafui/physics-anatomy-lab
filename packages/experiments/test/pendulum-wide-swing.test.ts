import { describe, expect, test } from "bun:test";
import { periodExact, periodSmallAngle } from "@pa/physics";

import { benchPeriod, simplePendulum, wideSwing, WIDE_SWING_DEG } from "../src";

const timing = { startedAt: 0, counts: [], stoppedAt: 36 };
const ctx = (amplitudeDeg: number) => ({
  timing,
  period: benchPeriod(9.81, 0.8, amplitudeDeg),
  g: 9.81,
  amplitudeDeg,
  length: 0.8,
});

describe("a swing pulled too wide (a safe failure the coach explains)", () => {
  test("judged once the timing is stopped, so one timing is one try", () => {
    expect(wideSwing.check({ ...ctx(30), timing: { startedAt: 0, counts: [1.8] } })).toEqual([]);
  });

  test("the WASSCE precaution: under 10° is fine", () => {
    expect(WIDE_SWING_DEG).toBe(10);
    expect(wideSwing.check(ctx(simplePendulum.amplitudeDeg))).toEqual([]);
  });

  test("a wide swing is flagged with how much longer it makes T, from the exact period", () => {
    const [f] = wideSwing.check(ctx(30));
    expect(f?.rule).toBe("pendulum-wide-swing");
    const exact = periodExact({ length: 0.8, g: 9.81, amplitude: (30 * Math.PI) / 180 });
    const small = periodSmallAngle({ length: 0.8, g: 9.81 });
    expect(f?.params?.percent).toBe(Number(((exact / small - 1) * 100).toFixed(1)));
    expect(f?.params?.angle).toBe(30);
  });
});
