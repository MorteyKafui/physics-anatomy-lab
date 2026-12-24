/** The three ways to hang the springs, by name, and the formulas of each. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import { springPeriodLight } from "@pa/physics";

import type { Cases, Formula, Happens } from "../_screen/types";
import { fitted, gOf, JOINS, readingsOf, type SpringState } from "./model";

export const SPRING_CASES: Cases<SpringState> = {
  label: t("ms.case"),
  options: JOINS.map((join) => ({
    id: join,
    label: t(`ms.case.${join}` as MessageKey),
    set: (s) => fitted({ ...s, join }),
  })),
  now: (s) => s.join,
};

export function happensOf(s: SpringState): Happens {
  const r = readingsOf(s);
  const [k, joint, m] = [s.stiffness, r.joint, s.load / 1000];
  // Worked from the numbers as they are printed, so that anyone's calculator agrees.
  const g = Number(gOf(s).toFixed(2));
  const says = (key: string) => t(`ms.formula.${key}` as MessageKey);
  const hangs: Formula = {
    says: says("hangs"),
    formula: "x = mg ÷ K",
    worked: `x = ${m} × ${g} ÷ ${joint} = ${((m * g) / joint).toFixed(4)} m`,
  };
  const others: Formula[] = [
    {
      says: says("period"),
      formula: "T = 2π√(m ÷ K)",
      worked: `T = 2π√(${m} ÷ ${joint}) = ${springPeriodLight(m, joint).toFixed(3)} s`,
    },
    {
      says: says("energy"),
      formula: "E = ½KA²",
      worked: `E = ½ × ${joint} × ${s.pull / 100}² = ${(0.5 * joint * (s.pull / 100) ** 2).toPrecision(3)} J`,
    },
  ];
  const formulas: [Formula, ...Formula[]] =
    s.join === "one"
      ? [hangs, ...others]
      : [
          {
            says: says(s.join),
            formula: s.join === "series" ? "1/K = 1/k + 1/k" : "K = k + k",
            worked:
              s.join === "series"
                ? `K = ${k} ÷ 2 = ${joint} N/m`
                : `K = ${k} + ${k} = ${joint} N/m`,
          },
          hangs,
          ...others,
        ];
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`ms.row.${id}` as MessageKey),
    value,
    change,
  });
  return {
    title: t(`ms.case.${s.join}.title` as MessageKey),
    formulas,
    rows: [
      row(
        "share",
        `${(r.weight / (s.join === "parallel" ? 2 : 1)).toFixed(2)} N`,
        t(s.join === "parallel" ? "ms.row.share.half" : "ms.row.share.all"),
      ),
      row("stretch", `${r.stretch.toFixed(1)} cm`),
      row("period", `${r.period.toFixed(3)} s`),
      row("half", `${r.half.toPrecision(2)} s`),
    ],
    why: t(`ms.case.${s.join}.why` as MessageKey),
  };
}
