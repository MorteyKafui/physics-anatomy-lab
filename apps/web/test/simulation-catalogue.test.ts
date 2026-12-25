import { describe, expect, test } from "bun:test";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { SIMULATIONS } from "../src/app/_landing/simulations";
import { snap } from "../src/app/simulations/_screen/logic";
import { topOf, type Simulation } from "../src/app/simulations/_screen/types";

// Every simulation, now and later (ADR 0061): what the shared screen needs from each, so a new
// one cannot be added with a part missing. Each is read from its own folder, by the site's list.
const DEFINED = await Promise.all(
  SIMULATIONS.filter((s) => s.live).map(async ({ id }) => {
    const own = (await import(`../src/app/simulations/${id}/sim`)) as Record<string, unknown>;
    const sim = Object.values(own).find((v) => (v as { id?: string }).id === id);
    if (!sim) throw new Error(`simulations/${id}/sim.tsx exports no simulation with that id`);
    return sim as Simulation<never>;
  }),
);
/** Each kind of an apparatus that comes in more than one has a screen of its own to check. */
const SCREENS = DEFINED.flatMap((sim) => [...(sim.forms?.all ?? [sim])]);

test("every folder of a simulation is on the list, and every live one is on the shelf with a name, a line and a picture", () => {
  const live = SIMULATIONS.filter((s) => s.live).map((s) => s.id);
  const folders = readdirSync(join(import.meta.dir, "../src/app/simulations"))
    .filter((f) => existsSync(join(import.meta.dir, "../src/app/simulations", f, "sim.tsx")))
    .sort();
  expect(folders).toEqual(SIMULATIONS.map((s) => s.id).sort() as string[]);
  for (const id of live) {
    for (const key of ["text", "figure", "find"].map((k) => `page.card.${id}.${k}`))
      expect(hasMessage(key), key).toBe(true);
    expect(hasMessage(`sim.name.${id}`)).toBe(true);
    expect(existsSync(join(import.meta.dir, `../public/simulations/${id}-card.webp`)), id).toBe(
      true,
    );
  }
  for (const s of SIMULATIONS) expect(hasMessage(`page.topic.${s.topic}`)).toBe(true);
});

test("the kinds of one apparatus open on themselves and share what the screen keeps between them", () => {
  for (const sim of DEFINED)
    for (const form of sim.forms?.all ?? []) {
      expect(sim.forms!.of(form.initial)).toBe(form);
      expect([form.id, form.name]).toEqual([sim.id, sim.name]);
      expect(form.layers.map((l) => [l.id, l.on])).toEqual(sim.layers.map((l) => [l.id, l.on]));
      expect(form.puzzles).toBe(sim.puzzles);
    }
});

for (const sim of SCREENS)
  describe(`${sim.name} ${sim.subtitle}`, () => {
    const start = sim.initial;
    const off = Object.fromEntries(sim.layers.map((l) => [l.id, l.on]));

    test("asks a question in plain words, and has a name that matches its card", () => {
      expect(sim.question.endsWith("?")).toBe(true);
      expect(sim.lead.length).toBeGreaterThan(40);
      expect(sim.name).toBe(t(`sim.name.${sim.id}` as MessageKey));
    });

    test("has at least three things to find, and none is found when it opens", () => {
      expect(sim.prompts.length).toBeGreaterThanOrEqual(3);
      expect(new Set(sim.prompts.map((p) => p.id)).size).toBe(sim.prompts.length);
      for (const p of sim.prompts) {
        expect(p.found(start, [start], off), p.id).toBe(false);
        const text = typeof p.text === "string" ? p.text : p.text(start);
        expect(text.length).toBeGreaterThan(20);
        expect(text).not.toMatch(/NaN|undefined|\{/);
      }
    });

    test("the first thing to find is somewhere its first controls can reach", () => {
      // Swept one at a time from the opening set-up, as a visitor who knows no physics would.
      const [first] = sim.prompts;
      const got = sim.controls.some(
        (c) =>
          c.kind === "number" &&
          Array.from({ length: Math.round((c.spec.max - c.spec.min) / c.spec.step) + 1 }, (_, i) =>
            c.set(start, snap(c.spec.min + i * c.spec.step, c.spec)),
          ).some((s) => first!.found(s, [start], off)),
      );
      // Or its first button does it, where the button changes the set-up itself.
      const pressed = sim.actions[0]?.set?.(start);
      expect(got || (pressed !== undefined && first!.found(pressed, [start], off))).toBe(true);
    });

    test("an action kept back names something that can be found", () => {
      const ids = sim.prompts.map((p) => p.id);
      // A run's own button comes first; otherwise the first action does, and is never kept back.
      if (!sim.run) expect(sim.actions[0]!.after).toBeUndefined();
      for (const a of sim.actions) if (a.after) expect(ids).toContain(a.after);
    });

    test("its numbers can be typed, and its opening values are ones the controls can make", () => {
      for (const c of sim.controls)
        if (c.kind === "number") {
          expect(snap(c.get(start), c.spec)).toBe(c.get(start));
          for (const v of c.presets?.values ?? []) expect(snap(v, c.spec)).toBe(v);
          // The ends of its range give numbers too.
          for (const v of [c.spec.min, c.spec.max]) {
            const s = c.set(start, v);
            expect(sim.watch(s).value).not.toMatch(/NaN/);
            for (const r of sim.readings(s)) expect(r.value, r.id).not.toMatch(/NaN/);
          }
        } else expect(c.options.map((o) => o.value)).toContain(c.get(start));
    });

    test("a named case is lit once pressed, and what happens has its numbers in every one", () => {
      const cases = sim.cases?.options.map((o) => ({ id: o.id, s: o.set(start) })) ?? [];
      for (const { id, s } of cases) {
        expect(sim.cases!.now(s)).toBe(id);
        expect(sim.same(sim.decode(new URLSearchParams(sim.encode(s)).toString(), start), s)).toBe(
          true,
        );
        // It takes nobody straight to an answer: one that would is kept back until that is found.
        const after = sim.cases!.options.find((o) => o.id === id)!.after ?? sim.cases!.after;
        if (after) expect(sim.prompts.map((p) => p.id)).toContain(after);
        else expect(sim.prompts[0]!.found(s, [start], off), id).toBe(false);
      }
      const { forms } = DEFINED.find((d) => d.id === sim.id)!;
      for (const s of [start, ...cases.map((c) => c.s)]) {
        // A case may be of the other kind of apparatus, whose own screen then says what happens.
        const h = (forms?.of(s) ?? sim).happens?.(s);
        if (!h) continue;
        for (const f of h.formulas) expect(f.says.length).toBeGreaterThan(20);
        expect(JSON.stringify(h)).not.toMatch(/NaN|undefined|Infinity|\{[a-z]/);
      }
    });

    test("a puzzle starts away from its answer, hides what gives it away, and can be answered", () => {
      const { forms } = DEFINED.find((d) => d.id === sim.id)!;
      const kinds = forms ?? { all: [sim], of: () => sim };
      const ids = new Set(sim.puzzles?.map((p) => p.id));
      expect(ids.size).toBe(sim.puzzles?.length ?? 0);
      for (const p of sim.puzzles ?? []) {
        if (p.kind === "guess") {
          expect(p.options.map((o) => o.id)).toContain(p.right);
          expect(sim.same(p.from, p.to)).toBe(false);
          continue;
        }
        if (p.kind === "match") {
          expect(sim.run!.tracks.map((x) => x.id)).toContain(p.track);
          for (const target of p.targets) {
            expect(p.near(target, target)).toBe(true);
            expect(p.near(p.start, target)).toBe(false);
            expect(p.why(target)).not.toMatch(/NaN|undefined|\{/);
          }
          continue;
        }
        const known = {
          controls: kinds.all.flatMap((k) => k.controls).map((c) => c.id),
          actions: sim.actions.map((a) => a.id),
          layers: sim.layers.map((l) => l.id),
        };
        for (const part of ["controls", "actions", "layers"] as const)
          for (const id of p.hides[part] ?? []) expect(known[part]).toContain(id);
        if (p.kind === "aim") {
          for (const secret of p.secrets) {
            const s = p.start(secret);
            expect(p.hits(s)).toBe(false);
            const to = p.answer(secret);
            expect(p.hits(to)).toBe(true);
            for (const words of [p.missed(s), p.why(to), ...p.hints])
              expect(words).not.toMatch(/NaN|undefined|\{/);
          }
          continue;
        }
        for (const secret of p.secrets) {
          const s = p.start(secret);
          expect(p.answer(s)).toBe(secret);
          expect(snap(secret, p.spec)).toBe(secret);
          // What stays in view does not say it: the number to watch, or a control's note.
          const said = `${secret} ${p.unit}`;
          const own = kinds.of(s);
          const watch = own.watch(s);
          expect(`${watch.value} ${watch.unit}`).not.toBe(said);
          for (const c of own.controls)
            if (!p.hides.controls?.includes(c.id)) expect(c.note?.(s) ?? "").not.toContain(said);
          expect(p.why(s)).not.toMatch(/NaN|undefined|\{/);
        }
      }
    });

    test("its graphs show where the apparatus is, on their line", () => {
      expect(sim.graphs[0].when).toBeUndefined();
      const opening = sim.initial;
      const named = sim.cases?.options.map((o) => o.set(opening)) ?? [];
      for (const g of sim.graphs) {
        // One that is offered for some set-ups only is checked in the first of them.
        const start = [opening, ...named].find((s) => g.when?.(s) ?? true)!;
        const [x, y] = g.point(start);
        expect(
          x >= (g.xMin ?? 0) && x <= g.xMax && y >= (g.yMin?.(start) ?? 0) && y <= topOf(g, start),
          g.id,
        ).toBe(true);
        const line = g.line(start);
        expect(line.length).toBeGreaterThan(1);
        for (let i = 1; i < line.length; i++)
          expect(line[i]![0]).toBeGreaterThanOrEqual(line[i - 1]![0]);
        // Read off the line at the point's place, it gives the point.
        const after = Math.max(
          1,
          line.findIndex(([v]) => v >= x),
        );
        const [[x0, y0], [x1, y1]] = [line[after - 1]!, line[after]!];
        const there = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
        const off = Math.abs(there - y) / topOf(g, start);
        // A line to reach is not reached yet: there is something to find.
        if (g.goal) expect(off, g.id).toBeGreaterThan(0.05);
        else expect(off, g.id).toBeLessThan(0.02);
        for (const words of [g.label(start), g.caption(start)])
          expect(words).not.toMatch(/NaN|undefined|\{/);
      }
    });

    test("what is done during a run is not another set-up, and is undone when it is held again", () => {
      for (const { during } of sim.actions) {
        if (!during) continue;
        const done = during.set(start, 0);
        expect([during.done(start), during.done(done)]).toEqual([false, true]);
        expect(sim.same(start, done)).toBe(true);
        expect(during.done(sim.run!.again!(done))).toBe(false);
        expect(sim.run!.again!(start)).toBe(start);
      }
    });

    test("its link brings back the same set-up, and nonsense is kept in range", () => {
      const query = new URLSearchParams(sim.encode(start)).toString();
      expect(sim.same(sim.decode(query, start), start)).toBe(true);
      const wild = new URLSearchParams(
        Object.keys(sim.encode(start)).map((k) => [k, "1e9"]),
      ).toString();
      for (const c of sim.controls)
        if (c.kind === "number") {
          const v = c.get(sim.decode(wild, start));
          expect(v >= c.spec.min && v <= c.spec.max, c.id).toBe(true);
        }
    });

    test("its parts are lettered in order, and its tour has its own words", () => {
      expect(sim.legend.map((e) => e.letter)).toEqual(
        sim.legend.map((_, i) => String.fromCharCode(65 + i)),
      );
      for (const stop of ["apparatus", "change", "see", "time", "graph"])
        for (const part of ["title", "text"])
          expect(hasMessage(`sim.tour.${sim.id}.${stop}.${part}`), stop).toBe(true);
    });
  });
