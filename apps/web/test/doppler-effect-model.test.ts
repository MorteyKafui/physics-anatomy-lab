import { describe, expect, test } from "bun:test";

import { isRight } from "../src/app/simulations/_screen/puzzle";
import { judge, survey } from "../src/app/simulations/_screen/walk";
import { happensFaster, meterOf, soundOf } from "../src/app/simulations/doppler-effect/faster";
import { happensOf } from "../src/app/simulations/doppler-effect/happens";
import {
  ASIDE,
  boomOf,
  CASES,
  coneOf,
  endOf,
  FASTER,
  heard,
  INITIAL,
  lineOf,
  loudness,
  PITCH,
  readingsOf,
  ridersOf,
  sidesOf,
  SOUND,
  SPEED,
  type Case,
  type DopplerState,
} from "../src/app/simulations/doppler-effect/model";
import { DOPPLER_PUZZLES } from "../src/app/simulations/doppler-effect/puzzles";
import { DOPPLER_EFFECT } from "../src/app/simulations/doppler-effect/sim";
import { DOPPLER_WALK } from "../src/app/simulations/doppler-effect/walk";

const as = (which: Case, more: Partial<DopplerState> = {}): DopplerState => ({
  ...INITIAL,
  which,
  siren: 40,
  mic: 25,
  ...more,
});
const found = (id: string, s: DopplerState, before: readonly DopplerState[] = [INITIAL]) =>
  DOPPLER_EFFECT.prompts.find((p) => p.id === id)!.found(s, before, {});
const [f, c, vs, vo] = [700, SOUND, 40, 25];
/** The formulas as a textbook prints them. */
const BOOK: Readonly<Record<(typeof CASES)[number], number>> = {
  past: (f * c) / (c - vs),
  "siren-to": (f * c) / (c - vs),
  "siren-from": (f * c) / (c + vs),
  "mic-to": (f * (c + vo)) / c,
  "mic-from": (f * (c - vo)) / c,
  "both-to": (f * (c + vo)) / (c - vs),
  "both-from": (f * (c - vo)) / (c + vs),
  chase: (f * (c - vo)) / (c - vs),
};

describe("every case of the Doppler effect", () => {
  for (const which of CASES)
    test(`${which}: the textbook's formula, what is heard on the track, and the words agree`, () => {
      const s = as(which);
      const r = readingsOf(s);
      expect(r.heard).toBeCloseTo(BOOK[which], 9);
      // On the track it is worked out from where each was as the sound left, not by the formula.
      const end = endOf(s);
      expect(end).toBeGreaterThan(0.3);
      if (which !== "past")
        for (const share of [0, 0.5, 1]) expect(lineOf(s, end * share)).toBeCloseTo(r.heard, 6);
      // The waves meet the microphone at c plus or minus its speed, whatever the siren does.
      expect(r.heard * r.wave).toBeCloseTo(r.meet, 6);

      const h = happensOf(s);
      expect(h.formulas[0].worked).toContain(`${r.heard.toFixed(0)} Hz`);
      const row = (id: string) => h.rows.find((x) => x.id === id)!.change!;
      const word = (now: number, was: number, up: string, down: string) =>
        Math.abs(now / was - 1) < 1e-9 ? "the same" : now > was ? up : down;
      const first = (text: string) => text.split(", then ")[0];
      expect(first(row("pitch"))).toBe(word(r.heard, f, "higher", "lower"));
      expect(first(row("wave"))).toBe(word(r.wave, c / f, "longer", "shorter"));
      expect(row("meet")).toBe(word(r.meet, c, "faster", "slower"));
      expect(row("sound")).toBe("the same");
    });

  test("the sum printed gives the number printed, for every case and any speeds", () => {
    for (const which of CASES)
      for (const [siren, mic] of [
        [40, 25],
        [0, 300],
        [300, 0],
      ] as const) {
        const { worked } = happensOf(as(which, { siren, mic })).formulas[0];
        for (const [, sum, said] of worked.matchAll(/([\d.() ×÷+−]*\d\)?) = (\d+) Hz/g)) {
          const js = sum!.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
          const value = Function(`return ${js.trim()}`)() as number;
          // The speed of sound is printed to one decimal place.
          expect(Math.abs(value / Number(said) - 1), worked).toBeLessThan(0.003);
        }
        expect(worked).not.toMatch(/NaN|undefined/);
      }
  });

  test("the pair stay on the track and apart for the whole run", () => {
    for (const which of CASES)
      for (const siren of [1, 40, 300])
        for (const mic of [1, 60, 300]) {
          const s = as(which, { siren, mic });
          const { siren: a, mic: b } = ridersOf(s);
          const end = endOf(s);
          expect(end > 0 && Number.isFinite(end), which).toBe(true);
          const [x, y] = [a.from + a.speed * end, b.from + b.speed * end];
          expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(85 + 1e-6);
          if (which !== "past") expect(Math.abs(x - y)).toBeGreaterThanOrEqual(24 - 1e-6);
        }
    expect(endOf(as("both-to", { siren: 0, mic: 0 }))).toBe(Infinity);
  });
});

describe("the siren going past", () => {
  test("what is heard falls all the way, between the pitches coming and going", () => {
    for (const siren of [1, 30, 171, SPEED.max])
      for (const aside of [ASIDE.min, ASIDE.max]) {
        const s = as("past", { siren, aside });
        const { heard: coming, gone } = readingsOf(s);
        let last = Infinity;
        for (let i = 0; i <= 50; i++) {
          const pitch = lineOf(s, (endOf(s) * i) / 50);
          expect(pitch).toBeLessThan(last);
          expect(pitch < coming && pitch > gone).toBe(true);
          last = pitch;
        }
        expect(last).toBeLessThan(s.pitch);
      }
    expect(lineOf(INITIAL, endOf(INITIAL) + 0.1)).toBeNaN();
  });

  test("it is loudest close by, and never louder than the player's most", () => {
    const near = as("past", { aside: 5 });
    expect(loudness(near, 80 / 40)).toBe(1);
    expect(loudness(near, 0)).toBeLessThan(0.25);
  });
});

describe("what there is to find, and where the simple rule breaks", () => {
  test("the four things to find are where they should be", () => {
    for (const pitch of [PITCH.min, PITCH.max])
      expect(found("octave", as("past", { pitch, siren: Math.round(SOUND / 3) }))).toBe(true);
    expect(found("octave", as("past", { siren: 100 }))).toBe(false);
    for (const which of CASES) expect(found("both", as(which)), which).toBe(which === "both-to");
    // Both at the same speeds, no case is higher than that one.
    const most = Math.max(...CASES.map((w) => readingsOf(as(w, { siren: 40, mic: 40 })).heard));
    expect(readingsOf(as("both-to", { siren: 40, mic: 40 })).heard).toBe(most);
    const siren = as("siren-to", { siren: 120 });
    const mic = as("mic-to", { mic: 120 });
    expect(found("swap", mic, [siren])).toBe(true);
    expect(found("swap", siren, [mic])).toBe(true);
    expect(found("swap", mic, [INITIAL])).toBe(false);
    expect(found("same", as("chase", { siren: 50, mic: 50 }))).toBe(true);
    expect(found("same", as("chase"))).toBe(false);
    expect(readingsOf(as("chase", { siren: 50, mic: 50 })).heard).toBeCloseTo(700, 9);
  });

  test("the simple rule holds for slow sirens and breaks at about an ambulance's speed", () => {
    for (const pitch of [PITCH.min, 700, PITCH.max]) {
      const [slow, fast] = survey(DOPPLER_WALK, { ...INITIAL, pitch }).stretches;
      expect([slow!.holds, fast!.holds]).toEqual([true, false]);
      expect(slow!.to).toBeGreaterThan(24);
      expect(slow!.to).toBeLessThan(28);
    }
    expect(judge(DOPPLER_WALK, INITIAL, SOUND / 2).full).toBeCloseTo(1400, 6);
  });

  test("the point is on both graphs' lines in every case", () => {
    for (const which of CASES)
      for (const g of DOPPLER_EFFECT.graphs) {
        const s = as(which, { siren: 45, mic: 45 });
        const [x, y] = g.point(s);
        const line = g.line(s);
        const i = Math.max(
          1,
          line.findIndex(([v]) => v >= x),
        );
        const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!];
        expect(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0), `${which} ${g.id}`).toBeCloseTo(y, 6);
      }
  });

  test("a share link opens on its set-up, and a broken one is kept in range", () => {
    const s: DopplerState = {
      which: "chase",
      pitch: 520,
      siren: 115,
      mic: 60,
      faster: 655,
      aside: 33,
    };
    const query = new URLSearchParams(DOPPLER_EFFECT.encode(s)).toString();
    expect(DOPPLER_EFFECT.decode(query, INITIAL)).toEqual(s);
    expect(DOPPLER_EFFECT.decode("case=up&vs=999&vo=-1&vf=9&f=cat&d=-4", INITIAL)).toEqual({
      which: "past",
      siren: 300,
      mic: 0,
      faster: 420,
      pitch: 700,
      aside: 5,
    });
    expect(heard(s, 0).ago).toBeGreaterThan(0);
  });
});

describe("the puzzles", () => {
  test("the two pitches on the meter give the siren's speed, whatever note it makes", () => {
    const [trap] = DOPPLER_PUZZLES;
    if (trap?.kind !== "hidden") throw new Error("the first is the speed trap");
    // The way its last hint gives, with the number printed in it.
    const c = Number(
      /Speed = (\d+) × \(high − low\) ÷ \(high \+ low\)/.exec(trap.hints.at(-1)!)![1],
    );
    for (const secret of trap.secrets)
      for (const pitch of [PITCH.min, 700, PITCH.max]) {
        const s = { ...trap.start(secret), pitch };
        // As the meter shows them, to a hertz, and each a hertz out at worst.
        for (const [a, b] of [
          [0, 0],
          [1, -1],
          [-1, 1],
        ] as const) {
          const high = Math.round(heard(s, 0).pitch) + a;
          const low = Math.round(heard(s, endOf(s)).pitch) + b;
          const said = Math.round((c * (high - low)) / (high + low));
          expect(isRight(said, secret, trap.within), `${said} for ${secret} at ${pitch}`).toBe(
            true,
          );
        }
        expect(trap.hints.join(" ") + trap.ask).not.toContain(`${secret} m/s`);
        const [, sum, v] = /give (.*) = (\d+) m\/s/.exec(trap.why(s))!;
        const worked = Number(
          new Function(`return ${sum!.replace("×", "*").replace("÷", "/").replace("−", "-")}`)(),
        );
        expect(Math.round(worked)).toBe(Number(v));
        expect(Math.abs(Number(v) - secret)).toBeLessThanOrEqual(1);
      }
  });

  test("a siren that comes straight at the microphone is heard at one steady pitch", () => {
    const nearer = DOPPLER_PUZZLES[1];
    if (nearer?.kind !== "guess") throw new Error("the second is a guess");
    const s = nearer.to;
    const first = heard(s, 0).pitch;
    expect(first).toBeGreaterThan(s.pitch);
    for (const share of [0.3, 0.6, 1])
      expect(heard(s, share * endOf(s)).pitch).toBeCloseTo(first, 9);
    // It only gets louder.
    expect(loudness(s, endOf(s))).toBeGreaterThan(loudness(s, 0));
  });
});

describe("a siren faster than sound", () => {
  const every = [FASTER.min, 480, 590, FASTER.max].flatMap((faster) =>
    [ASIDE.min, 10, 27, ASIDE.max].map((aside) => as("faster", { faster, aside })),
  );
  /** Works a printed sum out again, its angles in degrees. */
  const work = (sum: string) =>
    Number(
      new Function(
        `return ${sum
          .replace(/tan ([\d.]+)°/g, "Math.tan(($1 * Math.PI) / 180)")
          .replace(/sin ([\d.]+)°/g, "Math.sin(($1 * Math.PI) / 180)")
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/−/g, "-")}`,
      )(),
    );

  test("its waves are measured behind it, and never in front", () => {
    for (const s of every) {
      const [ahead, behind] = sidesOf(s);
      expect(ahead).toBeUndefined();
      expect(behind).toBeCloseTo((s.faster + SOUND) / s.pitch, 12);
    }
  });

  test("its boom comes while the siren is still on the track, wherever the microphone is", () => {
    for (const s of every) {
      const boom = boomOf(s);
      expect(boom.time).toBeGreaterThan(0.1);
      expect(boom.time).toBeLessThan(endOf(s));
      expect(meterOf(s, 0)).toBe("Quiet");
      expect(meterOf(s, boom.time - 1e-4)).toBe("Quiet");
      expect(meterOf(s, boom.time + 1e-4)).toBe("BOOM");
      expect([soundOf(s, 0, boom.time - 1e-4), soundOf(s, 1, boom.time - 1e-4)]).toEqual([
        NaN,
        NaN,
      ]);
      // Two sounds after it, and the one that comes backwards is always the higher.
      const [after, before] = [soundOf(s, 0, endOf(s)), soundOf(s, 1, endOf(s))];
      expect(after).toBeGreaterThan(coneOf(s).forwards);
      expect(before).toBeGreaterThan(coneOf(s).backwards);
      expect(before).toBeGreaterThan(after);
      expect(soundOf(s, 0, endOf(s) + 0.01)).toBeNaN();
    }
  });

  test("the sums printed give the numbers printed", () => {
    let sums = 0;
    for (const s of every)
      for (const f of happensFaster(s).formulas) {
        const [, sum, answer] = /^= (.*?) = ([\d.]+)/.exec(f.worked)!;
        const places = answer!.split(".")[1]?.length ?? 0;
        // The cone's angle is printed to a tenth of a degree, and worked on with.
        const off = Math.max(0.5000001 / 10 ** places, Number(answer) * 0.004);
        expect(Math.abs(work(sum!) - Number(answer)), f.worked).toBeLessThanOrEqual(off);
        sums++;
      }
    expect(sums).toBe(64);
  });

  test("the cone's angle, read to a tenth of a degree, gives the siren's speed", () => {
    const cone = DOPPLER_PUZZLES[2];
    if (cone?.kind !== "hidden") throw new Error("the third is the cone");
    const c = Number(/Speed = (\d+) ÷ sin/.exec(cone.hints.at(-1)!)![1]);
    for (const secret of cone.secrets) {
      const s = cone.start(secret);
      for (const out of [-0.1, 0, 0.1]) {
        const angle = Number(coneOf(s).degrees.toFixed(1)) + out;
        const said = Math.round(c / Math.sin((angle * Math.PI) / 180));
        expect(isRight(said, secret, cone.within), `${said} for ${secret}`).toBe(true);
      }
      const [, sum, v] = /^(.*) = (\d+) m\/s/.exec(cone.why(s))!;
      expect(Math.round(work(sum!))).toBe(Number(v));
    }
  });
});
