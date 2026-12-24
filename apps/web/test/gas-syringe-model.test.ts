import { describe, expect, test } from "bun:test";
import { crowd, step, SYRINGE, type Hit } from "@pa/apparatus/gas-syringe";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensOf } from "../src/app/simulations/gas-syringe/cases";
import {
  AIR,
  CELSIUS,
  CHOICES,
  filled,
  heated,
  INITIAL,
  LAWS,
  moved,
  pressureOf,
  readingsOf,
  speedCurve,
  slideRange,
  tapped,
  under,
  VOLUME,
  type GasState,
} from "../src/app/simulations/gas-syringe/model";
import { GAS_PUZZLES } from "../src/app/simulations/gas-syringe/puzzles";
import { GAS_SYRINGE } from "../src/app/simulations/gas-syringe/sim";
import { GAS_WALK } from "../src/app/simulations/gas-syringe/walk";

const found = (id: string, s: GasState, before: readonly GasState[] = [INITIAL]) =>
  GAS_SYRINGE.prompts.find((p) => p.id === id)!.found(s, before, {});

describe("the gas's numbers", () => {
  test("it opens at the room's pressure, and half the space doubles it", () => {
    expect(pressureOf(INITIAL)).toBeCloseTo(101.325, 9);
    expect(pressureOf({ ...INITIAL, volume: 25 })).toBeCloseTo(202.65, 9);
    expect(readingsOf(INITIAL).product).toBeCloseTo(101.325 * 0.05, 9);
  });

  test("nothing the controls can do takes the gauge past its end", () => {
    const worst = pressureOf({
      ...INITIAL,
      volume: VOLUME.min,
      celsius: CELSIUS.max,
      air: AIR.max,
    });
    expect(worst).toBeLessThan(SYRINGE.gauge);
    expect(worst).toBeGreaterThan(0.9 * SYRINGE.gauge);
  });

  test("the tap brings any set-up to the room's pressure, as near as a millilitre comes", () => {
    for (const volume of [VOLUME.min, 33.5, VOLUME.max])
      for (const celsius of [CELSIUS.min, 20, CELSIUS.max]) {
        const p = pressureOf(tapped({ ...INITIAL, volume, celsius, air: 30 }));
        // The control stops at 60 ml of air: cold and drawn right out, it could take a little more.
        expect(Math.abs(p / 101.325 - 1)).toBeLessThan(volume === VOLUME.max ? 0.08 : 0.035);
      }
  });

  test("the four things to find are where they should be", () => {
    expect(found("double", { ...INITIAL, volume: 25 })).toBe(true);
    expect(found("double", { ...INITIAL, volume: 30 })).toBe(false);
    // Hotter or with more air is not Boyle's law.
    expect(found("double", { ...INITIAL, volume: 30, celsius: 80 })).toBe(false);
    expect(found("heat", { ...INITIAL, celsius: 60 })).toBe(true);
    expect(found("heat", { ...INITIAL, celsius: 60, volume: 40 })).toBe(false);
    expect(found("less", { ...INITIAL, air: 25 })).toBe(true);
    const hot = { ...INITIAL, celsius: 60, volume: 57 };
    expect(found("same", hot)).toBe(true);
    expect(found("same", { ...hot, volume: 50 })).toBe(false);
  });

  test("Boyle's law holds for a slow push and breaks for a quick one", () => {
    for (const s of [INITIAL, { ...INITIAL, volume: 25, celsius: 80, air: 50 }]) {
      const [quick, slow] = survey(GAS_WALK, s).stretches;
      expect([quick!.holds, slow!.holds]).toEqual([false, true]);
    }
    const fast = judge(GAS_WALK, INITIAL, 0.5);
    expect(fast.gap).toBeGreaterThan(30);
    expect(fast.matters.map((e) => e.id)).toEqual(["warm"]);
    expect(fast.safe.map((e) => e.id)).toEqual(["pull"]);
  });
});

describe("the gas laws by name", () => {
  const charles = under(INITIAL, "charles");
  const back = (s: GasState) =>
    GAS_SYRINGE.decode(new URLSearchParams(GAS_SYRINGE.encode(s)).toString(), INITIAL);

  test("with the pressure kept the plunger slides, in step with the kelvins, and stops at its end", () => {
    const warm = heated(charles, 60);
    expect(warm.volume).toBeCloseTo((50 * 333.15) / 293.15, 9);
    expect(pressureOf(warm)).toBeCloseTo(pressureOf(INITIAL), 9);
    expect(found("same", warm)).toBe(true);
    // Back again it is where it was, however often it went.
    let s = charles;
    for (const c of [30, 44, 7, 61, 20]) s = heated(s, c);
    expect(s.volume).toBeCloseTo(50, 9);
    for (const volume of [VOLUME.min, 25, 50, VOLUME.max]) {
      const from = under({ ...INITIAL, volume }, "charles");
      const [low, high] = slideRange(from);
      expect(low).toBeLessThanOrEqual(from.celsius);
      expect(high).toBeGreaterThanOrEqual(from.celsius);
      for (const c of [CELSIUS.min, CELSIUS.max]) {
        const end = heated(from, c);
        expect(end.volume).toBeGreaterThanOrEqual(VOLUME.min);
        expect(end.volume).toBeLessThanOrEqual(VOLUME.max);
      }
    }
  });

  test("changing what a law keeps leaves it, and letting air in starts it again", () => {
    expect(moved(INITIAL, 40).law).toBe("boyle");
    expect(heated(INITIAL, 40).law).toBe("free");
    expect(moved(charles, 40).law).toBe("free");
    expect(heated(under(INITIAL, "pressure"), 40).law).toBe("pressure");
    expect(moved(under(INITIAL, "pressure"), 40).law).toBe("free");
    // Not by asking for what is already there.
    expect(moved(charles, 50)).toBe(charles);
    const less = filled(moved(INITIAL, 40), 30);
    expect(less).toMatchObject({ law: "boyle", from: { volume: 40, celsius: 20 } });
  });

  test("a link brings back the law and where it was taken up", () => {
    for (const s of [
      moved(INITIAL, 31.5),
      heated(charles, 47),
      heated(under({ ...INITIAL, volume: 30 }, "pressure"), 71),
      heated(moved(INITIAL, 31.5), 12),
    ])
      expect(GAS_SYRINGE.same(back(s), s), JSON.stringify(s)).toBe(true);
  });

  test("every sum printed gives the number printed, and it is the gauge's", () => {
    let sums = 0;
    for (const law of LAWS)
      for (const volume of [20, 33.5, 50])
        for (const air of [10, 37, 60])
          for (const celsius of [0, 20, 73]) {
            const from = under({ ...INITIAL, volume, air }, law);
            const s = law === "boyle" ? moved(from, 41) : heated(from, celsius);
            for (const { worked } of happensOf(s).formulas) {
              const [, sum, said] = /^\S+ = (.+) = ([\d.]+) /.exec(worked)!;
              const code = sum!
                .replaceAll("×", "*")
                .replaceAll("÷", "/")
                .replace("√", "Math.sqrt")
                .replace("π", "Math.PI");
              const value = new Function(`return ${code}`)() as number;
              const speed = worked.startsWith("v");
              expect(Math.abs(value - Number(said)), worked).toBeLessThanOrEqual(
                (speed ? 0.55 : 0.05) + 1e-9,
              );
              const real = speed
                ? readingsOf(s).speed
                : worked.startsWith("V")
                  ? s.volume
                  : pressureOf(s);
              // Worked with whole kelvins and tenths, so not to the last figure.
              expect(Math.abs(Number(said) / real - 1), worked).toBeLessThan(0.006);
              sums++;
            }
          }
    expect(sums).toBeGreaterThan(150);
  });

  test("absolute zero can be found from two readings of the gauge", () => {
    const [p] = GAS_PUZZLES;
    if (p?.kind !== "hidden") throw new Error("it is hidden");
    const s = p.start(-273);
    const gauge = (c: number) => Math.round(pressureOf(heated(s, c)));
    for (const [cold, hot] of [
      [0, 90],
      [10, 80],
    ] as const) {
      const each = (gauge(hot) - gauge(cold)) / (hot - cold);
      expect(Math.abs(cold - gauge(cold) / each + 273)).toBeLessThanOrEqual(p.within);
    }
    // Nothing beside the thermometer says it.
    for (const c of GAS_SYRINGE.controls) expect(c.note?.(s) ?? "").not.toMatch(/273|293|absolute/);
  });
});

describe("the molecules", () => {
  /** Blows on the plunger, each by how hard it lands, over a long time. */
  const push = (count: number, length: number, speed: number) => {
    const all = crowd(count);
    let sum = 0;
    for (let i = 0; i < 4000; i++) {
      const hits: Hit[] = [];
      const before = all.map((m) => m.vx);
      step(all, (0.002 * speed) / length, 0.002 * speed, hits);
      // Each molecule that turned at the plunger gave it twice its speed along the barrel.
      sum += all.reduce(
        (t, m, i) => t + (before[i]! > 0 && m.vx < 0 ? 2 * before[i]! * speed : 0),
        0,
      );
    }
    return sum;
  };

  test("stay inside, and their speeds are spread as Maxwell's are", () => {
    const all = crowd(4000);
    const square = all.reduce((t, m) => t + m.vx ** 2 + m.vy ** 2, 0) / all.length;
    expect(Math.abs(square / 2 - 1)).toBeLessThan(0.05);
    step(all, 0.7, 0.9);
    for (const m of all) expect(m.x >= 0 && m.x <= 1 && m.y >= 0 && m.y <= 1).toBe(true);
  });

  test("push as the gas law says: twice in half the space, and with the square of their speed", () => {
    const usual = push(300, 1, 1);
    expect(push(300, 0.5, 1) / usual).toBeCloseTo(2, 1);
    expect(push(300, 1, 1.5) / usual).toBeCloseTo(2.25, 1);
  });

  test("hit the plunger twice as often in half the space, and in step with their speed", () => {
    const blows = (length: number, speed: number) => {
      const hits: Hit[] = [];
      const all = crowd(300);
      for (let i = 0; i < 3000; i++) step(all, (0.002 * speed) / length, 0.002 * speed, hits);
      return hits.length;
    };
    const usual = blows(1, 1);
    expect(blows(0.5, 1) / usual).toBeCloseTo(2, 1);
    expect(blows(1, 1.5) / usual).toBeCloseTo(1.5, 1);
  });
});

describe("another gas in the syringe", () => {
  test("the gauge does not move, and the lighter the gas the faster it goes", () => {
    const speeds = CHOICES.map((gas) => {
      const s = { ...INITIAL, gas };
      expect(pressureOf(s)).toBe(pressureOf(INITIAL));
      expect(readingsOf(s).molecules).toBe(readingsOf(INITIAL).molecules);
      expect(found("swap", s)).toBe(gas !== "air");
      return readingsOf(s).speed;
    });
    expect(speeds[0]!).toBeGreaterThan(speeds[1]!);
    expect(speeds[1]!).toBeGreaterThan(speeds[2]!);
    expect(found("swap", { ...INITIAL, gas: "helium", celsius: 21 })).toBe(false);
  });

  test("a link says which gas, and the graph's line starts at absolute zero and goes through it", () => {
    for (const gas of CHOICES) {
      const s: GasState = { ...INITIAL, gas };
      const link = new URLSearchParams(GAS_SYRINGE.encode(s)).toString();
      expect(GAS_SYRINGE.same(GAS_SYRINGE.decode(link, INITIAL), s)).toBe(true);
      const line = speedCurve(s);
      expect(line[0]).toEqual([-273.15, 0]);
      const i = line.findIndex(([c]) => c >= s.celsius);
      expect(line[i - 1]![1]).toBeLessThan(readingsOf(s).speed);
      expect(line[i]![1]).toBeGreaterThanOrEqual(readingsOf(s).speed);
    }
  });

  test("helium loses the heat of a squeeze soonest, so Boyle's law breaks later for it", () => {
    const [helium, air, co2] = CHOICES.map((gas) => judge(GAS_WALK, { ...INITIAL, gas }, 5).gap);
    expect(helium!).toBeLessThan(air! / 3);
    expect(co2!).toBeGreaterThan(5);
  });

  test("a gas with no label is named by its average speed, to a metre a second", () => {
    const which = GAS_PUZZLES.find((p) => p.id === "which");
    if (which?.kind !== "hidden") throw new Error("the gas is hidden");
    const T = Number(/8\.314 × (\d+) ÷/.exec(which.hints.at(-1)!)![1]);
    for (const secret of which.secrets) {
      const s = which.start(secret);
      for (const off of [-0.5, 0, 0.5]) {
        const v = Math.round(readingsOf(s).speed + off);
        const grams = ((8 * 8.314 * T) / (3.142 * v * v)) * 1000;
        expect(isRight(Math.round(grams), secret, which.within), `${grams} ${secret}`).toBe(true);
      }
      // No two are so near that one could be taken for the other.
      for (const other of which.secrets)
        if (other !== secret) expect(Math.abs(other - secret)).toBeGreaterThan(2 * which.within);
      expect(which.why(s)).toContain(`${secret} g`);
    }
  });
});
