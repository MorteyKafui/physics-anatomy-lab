import { describe, expect, test } from "bun:test";

import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/converging-lens";
import "@pa/i18n/introduction/shell";
import "@pa/i18n/method-of-mixtures";
import "@pa/i18n/method-of-mixtures-solid";
import "@pa/i18n/ohms-law";

import { CATALOGUE } from "../src/app/experiments/catalogue";
import type { Introduction, Values } from "../src/app/lab/introduction/types";

// Every experiment in the catalogue, now and later, has its own Introduction (ADR 0057): a new one
// without it, or with a word or a number missing, fails here.

const load = async (id: string) =>
  ((await import(`../src/app/lab/introduction/${id}`)) as { introduction: Introduction })
    .introduction;

/** What every Introduction says, besides its controls, its readings and its words to learn. */
const SAYS = [
  ...["title", "text", "do", "matters", "know"].map((k) => `ask.${k}`),
  ...["title", "text", "more"].map((k) => `try.${k}`),
  ...["build", "measure", "tabulate", "plot", "analyse", "report"].map((k) => `plan.${k}`),
  "bench",
];

/** The ends and the middle of everything the student can set, together. */
function settings(intro: Introduction): Values[] {
  return intro.controls.reduce<Values[]>(
    (sets, c) =>
      sets.flatMap((s) =>
        [c.min, c.start, (c.min + c.max) / 2, c.max].map((v) => ({ ...s, [c.id]: v })),
      ),
    [{}],
  );
}

describe.each(CATALOGUE.map((e) => e.id))("the Introduction to %s", (id) => {
  const said = (intro: Introduction, key: string, params = {}) => {
    const full = `intro.${id}.${key}`;
    expect(hasMessage(full), full).toBe(true);
    const line = t(full as MessageKey, { ...intro.numbers, ...params });
    expect(line, full).not.toMatch(/\{\w+\}|undefined|NaN/);
    // "Experiment" is the word a visitor reads.
    expect(line, full).not.toMatch(/practical/i);
    return line;
  };

  test("says everything, with its numbers filled in", async () => {
    const intro = await load(id);
    expect(intro.id).toBe(id);
    const { params } = intro.read(settings(intro)[0]!, undefined);
    for (const key of SAYS) said(intro, key, params);
    for (const c of intro.controls) said(intro, `try.${c.id}`);
    expect(intro.words.length).toBeGreaterThan(0);
    for (const w of intro.words) {
      said(intro, `word.${w}`);
      said(intro, `word.${w}.means`);
    }
    if (intro.run) for (const k of ["run", "again", "speed"]) said(intro, `try.${k}`);
    // The question itself, for the exam, which shows nothing else.
    for (const k of ["title", "text"]) {
      const key = `experiments.${id}.question.${k}`;
      expect(hasMessage(key), key).toBe(true);
      expect(t(key as MessageKey, intro.numbers)).not.toMatch(/\{\w+\}/);
    }
  });

  test("has a card for every part, with nothing left out", async () => {
    const intro = await load(id);
    expect(intro.parts.length).toBeGreaterThan(3);
    for (const p of intro.parts)
      for (const [k, v] of Object.entries(p)) {
        expect(v, `${p.id} ${k}`).not.toMatch(/^experiments\.|\{\w+\}/);
        expect(v, `${p.id} ${k}`).not.toBe("");
      }
    // What the student reads from says how finely it can be read.
    expect(intro.parts.some((p) => p.least)).toBe(true);
    expect(new Set(intro.parts.map((p) => p.letter)).size).toBe(intro.parts.length);
  });

  test("answers for every setting the student can reach", async () => {
    const intro = await load(id);
    expect(intro.controls.length).toBeGreaterThan(0);
    for (const values of settings(intro))
      for (const ran of intro.run ? [undefined, 0, 5, 60, 6000] : [undefined]) {
        const now = intro.read(values, ran);
        expect(now.shown.length).toBeGreaterThan(0);
        for (const r of now.shown) {
          said(intro, `try.${r.id}`);
          expect(r.value).not.toMatch(/NaN|undefined|Infinity/);
        }
        said(intro, `try.note.${now.note}`, now.params);
        said(intro, "bench", now.params);
      }
  });
});

describe("what the student finds by trying", () => {
  const shown = (intro: Introduction, values: Values, ran?: number) =>
    Object.fromEntries(intro.read(values, ran).shown.map((r) => [r.id, r.value]));

  test("four times the thread takes twice as long to swing", async () => {
    const intro = await load("simple-pendulum");
    const [short, long] = [25, 100].map((length) => Number(shown(intro, { length }).period));
    expect(long! / short!).toBeCloseTo(2, 1);
  });

  test("as the current rises, the voltage falls", async () => {
    const intro = await load("ohms-law");
    const near = shown(intro, { jockey: 40 });
    const far = shown(intro, { jockey: 80 });
    expect(Number(far.current)).toBeGreaterThan(Number(near.current));
    expect(Number(far.voltage)).toBeLessThan(Number(near.voltage));
  });

  test("the picture is sharp in one stretch of the bench only, and there is a sharp place", async () => {
    const intro = await load("converging-lens");
    const { min, max, start, least } = intro.controls[0]!;
    const notes: string[] = [];
    for (let v = min; v <= max; v += least)
      notes.push(intro.read({ screen: Number(v.toFixed(1)) }, undefined).note);
    // Too near, then sharp, then too far: each once, in that order.
    expect(notes.filter((n, i) => n !== notes[i - 1])).toEqual(["near", "sharp", "far"]);
    expect(intro.read({ screen: start }, undefined).note).toBe("far");
  });

  test("the pins part unless the search pin is at the picture, and only from the side", async () => {
    const intro = await load("converging-lens-pins");
    const note = (eye: number, pin: number) => intro.read({ eye, pin }, undefined).note;
    expect(note(0, 40)).toBe("middle");
    expect(note(5, 40)).toBe("far");
    expect(note(-5, 22)).toBe("near");
    const { min, max } = intro.controls.find((c) => c.id === "pin")!;
    const clear = [];
    for (let v = min; v <= max; v += 0.1)
      if (note(5, Number(v.toFixed(1))) === "clear") clear.push(v);
    expect(clear.length).toBeGreaterThan(0);
    for (const pin of clear) expect(note(0, Number(pin.toFixed(1)))).toBe("clear");
  });

  test.each(["method-of-mixtures", "method-of-mixtures-solid"])(
    "%s: it rises, settles, and rises less with more cold water",
    async (id) => {
      const intro = await load(id);
      const { min, max, start } = intro.controls[0]!;
      expect(intro.read({ cold: start }, undefined).note).toBe("before");
      expect(intro.read({ cold: start }, 5).note).toBe("rising");
      expect(intro.read({ cold: start }, 6000).note).toBe("settled");
      const highest = (cold: number) => Number(shown(intro, { cold }, 6000).thermometer);
      expect(highest(min)).toBeGreaterThan(highest(max));
      expect(highest(max)).toBeGreaterThan(Number(shown(intro, { cold: max }).thermometer));
    },
  );
});
