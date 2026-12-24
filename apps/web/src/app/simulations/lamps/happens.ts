/** What the circuit does, as it is joined and as much of it as is working: its formulas and why. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import type { LampJoin } from "@pa/physics";

import type { Formula, Happens } from "../_screen/types";
import { CELL, readingsOf, type LampsState } from "./model";

export type Working = LampJoin | "one" | "none";

/** The circuit the current really takes: an empty holder can turn one kind into another. */
export function workingOf(s: LampsState): { kind: Working; lamps: readonly number[] } {
  const lamps = readingsOf(s).each.flatMap((e, i) => (e.current > 0 ? [i] : []));
  if (lamps.length === 0) return { kind: "none", lamps };
  if (lamps.length === 1) return { kind: "one", lamps };
  // Two left of a mixed three are in one loop, whichever they are.
  if (lamps.length === 2 && s.join !== "parallel") return { kind: "series", lamps };
  return { kind: s.join, lamps };
}

const SMALL = ["₁", "₂", "₃"];
const share = (light: number) => {
  const p = light * 100;
  return p === 0 ? "0" : p < 10 ? p.toFixed(1) : p.toFixed(0);
};

/** How the lamps' resistances make one: in letters, and with their numbers. */
function together(kind: Working, name: (i: number) => string, lamps: readonly number[]): string {
  const [a, b, c] = lamps.map(name);
  if (kind === "series") return lamps.map(name).join(" + ");
  if (kind === "parallel") return `1 ÷ (${lamps.map((i) => `1/${name(i)}`).join(" + ")})`;
  if (kind === "then") return `${a} + ${b} × ${c} ÷ (${b} + ${c})`;
  if (kind === "beside") return `(${a} + ${b}) × ${c} ÷ (${a} + ${b} + ${c})`;
  return a!;
}

export function happensOf(s: LampsState): Happens {
  const r = readingsOf(s);
  const { kind, lamps } = workingOf(s);
  const [emf, inside] = [s.cells * CELL.emf, s.cells * s.inside];
  const word = (part: string) => t(`lp.is.${kind}.${part}` as MessageKey);
  const battery = {
    id: "battery",
    name: t("lp.row.battery"),
    value: `${emf.toFixed(1)} V → ${r.battery.toFixed(2)} V`,
    change: t("lp.row.lost", { v: (emf - r.battery).toFixed(2) }),
  };
  if (kind === "none")
    return {
      title: word("title"),
      formulas: [
        { says: t("lp.formula.emf"), formula: "V = E", worked: `V = ${r.battery.toFixed(2)} V` },
      ],
      rows: [battery],
      why: t(s.open ? "lp.is.none.open" : "lp.is.none.why"),
    };
  const all = r.battery / r.main;
  // The lamp that takes the most is the brightest.
  const top = lamps.reduce((a, b) => (r.each[b]!.current > r.each[a]!.current * 1.0001 ? b : a));
  const lamp = r.each[top]!;
  const formulas: [Formula, ...Formula[]] = [
    {
      says: word("says"),
      formula: `R = ${kind === "one" ? "V ÷ I" : together(kind, (i) => `R${SMALL[i]}`, lamps)}`,
      worked: `R = ${
        kind === "one"
          ? `${r.battery.toFixed(2)} ÷ ${r.main.toFixed(4)}`
          : together(kind, (i) => r.each[i]!.resistance.toFixed(1), lamps)
      } = ${all.toFixed(2)} Ω`,
    },
    {
      says: t("lp.formula.current"),
      formula: "I = E ÷ (R + r)",
      worked: `I = ${emf.toFixed(1)} ÷ (${all.toFixed(2)} + ${inside.toFixed(2)}) = ${r.main.toFixed(4)} A`,
    },
    {
      says: t("lp.formula.power", { n: top + 1 }),
      formula: "P = I × V",
      worked: `P = ${lamp.current.toFixed(4)} × ${lamp.volts.toFixed(2)} = ${(lamp.current * lamp.volts).toFixed(3)} W`,
    },
  ];
  return {
    title: word("title"),
    formulas,
    rows: [
      ...lamps.map((i) => ({
        id: `lamp${i + 1}`,
        name: t("lp.row.lamp", { n: i + 1, r: r.each[i]!.resistance.toFixed(0) }),
        value: `${r.each[i]!.volts.toFixed(2)} V, ${(r.each[i]!.current * 1e3).toFixed(0)} mA`,
        change: t("lp.row.light", { light: share(r.light[i]!) }),
      })),
      battery,
      {
        id: "power",
        name: t("lp.row.power"),
        value: `${(r.main * r.battery).toFixed(3)} W`,
      },
    ],
    why: word("why"),
  };
}
