/** What the circuit does as it is built: its formulas with the visitor's numbers, and why. */
import { placeOf, type Post } from "@pa/apparatus/circuit-bench";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";

import type { Formula, Happens } from "../_screen/types";
import {
  ampsText,
  CELL,
  shownOf,
  significant,
  situationOf,
  voltsText,
  type BenchState,
} from "./model";

/** The post where the current splits or joins: what comes in, and what goes out, A. */
export function joinOf(s: BenchState): { into: number[]; out: number[] } | undefined {
  const { each } = shownOf(s);
  const at = new Map<Post, { into: number[]; out: number[] }>();
  for (const gap of Object.keys(s.parts)) {
    const i = each[gap]!.amps;
    // What a voltmeter alone draws through a part is too little to be a branch.
    if (Math.abs(i) < 1e-5) continue;
    const { a, b } = placeOf(gap);
    for (const [post, comes] of [
      [a, i < 0],
      [b, i > 0],
    ] as const) {
      const here = at.get(post) ?? { into: [], out: [] };
      here[comes ? "into" : "out"].push(Math.abs(i));
      at.set(post, here);
    }
  }
  return [...at.values()].find((j) => j.into.length + j.out.length > 2);
}

/** The cells that give anything, where they are one row: their push together, and their own resistance. */
export function battery(s: BenchState): { emf: number; inside: number } | undefined {
  const { each, cells, main, posts } = shownOf(s);
  const live = cells.filter((g) => each[g]!.amps !== 0);
  if (main === 0 || live.some((g) => Math.abs(Math.abs(each[g]!.amps) - main) > main * 1e-6))
    return undefined;
  // In turn, the current enters each cell at a height of its own; side by side, at the same one.
  const heights = live.map((g) => posts.get(placeOf(g)[each[g]!.amps > 0 ? "a" : "b"]) ?? 0);
  if (heights.some((h, i) => heights.some((k, j) => i < j && Math.abs(h - k) < 1e-3)))
    return undefined;
  // A cell the other way round pushes against the rest.
  const emf = live.reduce(
    (sum, g) => sum + (s.parts[g]!.turned ? 1 : -1) * Math.sign(each[g]!.amps) * CELL.emf,
    0,
  );
  return emf > 0 ? { emf, inside: live.length * CELL.inside } : undefined;
}

const four = (v: number) => significant(v, 4);

export function happensOf(s: BenchState): Happens {
  const { each, main } = shownOf(s);
  const what = situationOf(s);
  if (what !== "flows" && what !== "short")
    return {
      title: t("cb.is.nothing"),
      formulas: [{ says: t("cb.formula.nothing"), formula: "I = 0", worked: "I = 0 mA" }],
      rows: [],
      why: t(`cb.is.${what}` as MessageKey),
    };
  const formulas: Formula[] = [];
  const pick = s.pick && s.parts[s.pick] ? s.pick : undefined;
  const part = pick ? s.parts[pick]! : undefined;
  const live = pick ? each[pick]! : undefined;
  const whole = battery(s);
  if (whole && what === "short")
    formulas.push({
      says: t("cb.formula.short"),
      formula: "I = E ÷ (r + R)",
      worked: `I = ${whole.emf.toFixed(1)} ÷ (${whole.inside.toFixed(2)} + ${(whole.emf / main - whole.inside).toFixed(3)}) = ${main.toFixed(2)} A`,
    });
  if (part && live && live.amps !== 0) {
    const [i, v] = [Math.abs(live.amps), Math.abs(live.volts)];
    if (part.kind === "cell") {
      // Pushed backwards by the others, a cell has more than its own volts across it.
      const gives = (part.turned ? 1 : -1) * live.amps > 0;
      formulas.push({
        says: t(gives ? "cb.formula.cell" : "cb.formula.pushed"),
        formula: gives ? "V = E − Ir" : "V = E + Ir",
        worked: `V = ${CELL.emf.toFixed(1)} ${gives ? "−" : "+"} ${four(i)} × ${CELL.inside} = ${v.toFixed(3)} V`,
      });
    } else
      formulas.push(
        {
          says: t("cb.formula.ohm"),
          formula: "V = I × R",
          worked: `V = ${four(i)} × ${four(v / i)} = ${significant(v, 3)} V`,
        },
        {
          says: t("cb.formula.power"),
          formula: "P = I × V",
          worked: `P = ${four(i)} × ${four(v)} = ${significant(i * v, 3)} W`,
        },
      );
  }
  if (whole && what === "flows")
    formulas.push({
      says: t("cb.formula.whole"),
      formula: "I = E ÷ (r + R)",
      worked: `I = ${whole.emf.toFixed(1)} ÷ (${whole.inside.toFixed(2)} + ${four(whole.emf / main - whole.inside)}) = ${significant(main, 3)} A`,
    });
  const join = joinOf(s);
  if (join) {
    const sum = (list: readonly number[]) => list.map((i) => (i * 1e3).toFixed(1)).join(" + ");
    formulas.push({
      says: t("cb.formula.join"),
      formula: "I in = I out",
      worked: `${sum(join.into)} = ${sum(join.out)} mA`,
    });
  }
  if (formulas.length === 0)
    formulas.push({
      says: t("cb.formula.main"),
      formula: "I = Q ÷ t",
      worked: `I = ${significant(main, 3)} ÷ 1 = ${significant(main, 3)} A`,
    });
  const lamps = Object.entries(s.parts).filter(([, p]) => p.kind === "lamp");
  return {
    title: t(what === "short" ? "cb.is.short" : join ? "cb.is.split" : "cb.is.loop"),
    formulas: formulas as [Formula, ...Formula[]],
    rows: lamps.slice(0, 4).map(([gap], i) => {
      const l = each[gap]!;
      const share = l.light * 100;
      return {
        id: `lamp${i + 1}`,
        name: lamps.length > 1 ? t("cb.row.lamp", { n: i + 1 }) : t("cb.row.oneLamp"),
        value: `${voltsText(Math.abs(l.volts))}, ${ampsText(l.amps)}`,
        change: t("cb.row.light", { light: share < 0.5 ? "0" : share.toFixed(0) }),
      };
    }),
    why: t(what === "short" ? "cb.is.short.why" : join ? "cb.is.split.why" : "cb.is.loop.why"),
  };
}
