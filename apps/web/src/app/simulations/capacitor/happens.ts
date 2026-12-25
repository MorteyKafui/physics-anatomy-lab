/** What the capacitor does, as it is set: its formulas with the visitor's numbers, and why. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/capacitor";
import { EPSILON_0 } from "@pa/physics";

import type { Happens } from "../_screen/types";
import {
  areaOf,
  formulaOf,
  momentOf,
  nc,
  pf,
  platesOf,
  RELATIVE,
  significant,
  small,
  tauOf,
  voltsText,
  type CapState,
} from "./model";

const four = (v: number) => significant(v, 4);

export function happensOf(s: CapState): Happens {
  if (s.look === "charging") {
    const tau = tauOf(s);
    const full = momentOf({ ...s, way: "empty" }, 0);
    const after = momentOf(s, tau);
    return {
      title: t(`cp.is.${s.way}`),
      formulas: [
        {
          says: t("cp.formula.tau"),
          formula: "τ = R × C",
          worked: `τ = ${s.ohms} × ${s.farads} ÷ 1000 = ${significant(tau)} s`,
        },
        {
          says: t("cp.formula.first"),
          formula: "I = V ÷ R",
          worked: `I = ${s.emf} ÷ ${s.ohms} × 1000 = ${significant((s.emf / s.ohms) * 1e3)} µA`,
        },
        {
          says: t("cp.formula.full"),
          formula: "Q = C × V",
          worked: `Q = ${s.farads} × ${s.emf} ÷ 1000 = ${significant(full.charge * 1e3)} mC`,
        },
        {
          says: t("cp.formula.energy"),
          formula: "W = ½ × C × V²",
          worked: `W = 0.5 × ${s.farads} × ${s.emf}² ÷ 1000 = ${significant(full.energy * 1e3)} mJ`,
        },
      ],
      rows: [1, 2, 3].map((n) => {
        const v = n === 1 ? after.volts : momentOf(s, n * tau).volts;
        return {
          id: `after${n}`,
          name: t("cp.row.after", { n, s: significant(n * tau) }),
          value: small(v),
          change: t("cp.row.share", { p: ((v / s.emf) * 100).toFixed(0) }),
        };
      }),
      why: t(`cp.why.${s.way}`),
    };
  }
  const now = platesOf(s);
  const formula = formulaOf(s);
  const kind = s.joined ? "joined" : "alone";
  return {
    title: t(`cp.is.${kind}`),
    formulas: [
      {
        says: t("cp.formula.plates"),
        formula: "C = εᵣ × ε₀ × A ÷ d",
        worked: `C = ${RELATIVE[s.slab]} × ${four(EPSILON_0 * 1e12)} × ${four(areaOf(s))} ÷ ${(s.gap / 1e3).toFixed(4)} = ${pf(formula)}`,
      },
      s.joined
        ? {
            says: t("cp.formula.charge"),
            formula: "Q = C × V",
            worked: `Q = ${four(now.farads * 1e12)} × ${s.volts} ÷ 1000 = ${nc(now.charge)}`,
          }
        : {
            says: t("cp.formula.volts"),
            formula: "V = Q ÷ C",
            worked: `V = ${four(now.charge * 1e9)} ÷ ${four(now.farads * 1e12)} × 1000 = ${voltsText(now.volts)}`,
          },
      {
        says: t("cp.formula.work"),
        formula: "W = ½ × Q × V",
        worked: `W = 0.5 × ${four(now.charge * 1e9)} × ${four(now.volts)} ÷ 1000 = ${significant(now.energy * 1e6)} µJ`,
      },
    ],
    rows: [
      {
        id: "real",
        name: t("cp.row.real"),
        value: pf(now.farads),
        change: t("cp.row.more", { p: ((now.farads / formula - 1) * 100).toFixed(0) }),
      },
      {
        id: "field",
        name: t("cp.row.field"),
        value: `${significant(now.field / 1e3)} kV/m`,
      },
    ],
    why: t(`cp.why.${kind}${s.slab === "air" ? "" : ".slab"}` as MessageKey),
  };
}
