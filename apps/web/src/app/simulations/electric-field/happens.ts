/** What the field is at the probe: the simple formulas with the visitor's numbers, beside the truth. */
import { NAMES } from "@pa/apparatus/electric-field";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electric-field";
import { COULOMB } from "@pa/physics";

import type { Formula, Happens } from "../_screen/types";
import {
  aloneAt,
  apart,
  between,
  caseOf,
  forceText,
  formulaAt,
  probed,
  pushOf,
  significant,
  size,
  standing,
  strengthText,
  voltsText,
  type FieldState,
} from "./model";

const four = (v: number) => significant(v, 4);
/** Coulomb's constant, in kN m²/C² less its 10⁹s: with nC it gives volts for metres. */
const K = COULOMB * 1e-9;

export function happensOf(s: FieldState): Happens {
  const now = probed(s);
  const e = size(now);
  const force = {
    id: "force",
    name: t("ef.row.force"),
    value: forceText(e * 1e-9),
  };
  if (s.look === "plates") {
    const even = size(formulaAt(s));
    const share = even === 0 ? 1 : e / even;
    return {
      title: t(between(s) ? "ef.is.between" : "ef.is.outside"),
      formulas: [
        {
          says: t("ef.formula.plates"),
          formula: "E = V ÷ d",
          worked: `E = ${s.volts} ÷ ${(s.gap / 100).toFixed(3)} = ${significant(even / 1e3)} kV/m`,
        },
        {
          says: t("ef.formula.force"),
          formula: "F = q × E",
          worked: `F = 1 nC × ${significant(e / 1e3)} = ${significant(e / 1e3)} µN`,
        },
      ],
      rows: [
        {
          id: "field",
          name: t("ef.row.real"),
          value: strengthText(e),
          change:
            even === 0
              ? undefined
              : Math.abs(share - 1) < 0.02
                ? t("ef.row.same")
                : t("ef.row.share", { p: (share * 100).toFixed(0) }),
        },
        { id: "volts", name: t("ef.row.volts"), value: voltsText(now.v) },
      ],
      why: t(between(s) ? "ef.why.between" : "ef.why.outside"),
    };
  }
  const balls = standing(s);
  const each = balls.map((b, i) => ({ b, i, ...aloneAt(s, i) })).filter(({ b }) => b.q !== 0);
  const formulas: Formula[] = each.map(({ b, i, r, ...f }) => ({
    says: t("ef.formula.one", { name: NAMES[i]! }),
    formula: "E = k × Q ÷ r²",
    worked: `E = ${four(K)} × ${Math.abs(b.q)} ÷ ${r.toFixed(4)}² = ${significant(size(f) / 1e3)} kV/m`,
  }));
  if (each.length === 1) {
    const [one] = each;
    formulas.push({
      says: t("ef.formula.volts"),
      formula: "V = k × Q ÷ r",
      worked: `V = ${four(K)} × ${String(one!.b.q).replace("-", "−")} ÷ ${one!.r.toFixed(4)} = ${voltsText(one!.v)}`,
    });
  }
  if (each.length === 0)
    formulas.push({ says: t("ef.formula.none"), formula: "E = k × Q ÷ r²", worked: "E = 0 kV/m" });
  if (s.count === 2 && s.balls[0].q * s.balls[1].q !== 0) {
    const { formula } = pushOf(s);
    formulas.push({
      says: t("ef.formula.coulomb"),
      formula: "F = k × Q₁ × Q₂ ÷ d²",
      worked: `F = ${four(K)} × ${Math.abs(s.balls[0].q)} × ${Math.abs(s.balls[1].q)} ÷ ${(apart(s) / 100).toFixed(4)}² ÷ 1000 = ${significant(Math.abs(formula) * 1e6)} µN`,
    });
  }
  const push = s.count === 2 ? pushOf(s) : undefined;
  const kind = caseOf(s);
  return {
    title: t(`ef.is.${kind ?? "none"}`),
    formulas: formulas as [Formula, ...Formula[]],
    rows: [
      {
        id: "field",
        name: t("ef.row.field"),
        value: strengthText(e),
        change: each.length > 1 ? t("ef.row.arrows") : undefined,
      },
      { id: "volts", name: t("ef.row.volts"), value: voltsText(now.v) },
      force,
      ...(push
        ? [
            {
              id: "push",
              name: t("ef.row.push"),
              value: forceText(push.full),
              change:
                Math.abs(push.full) < 5e-10
                  ? undefined
                  : t(push.full > 0 ? "ef.row.apart" : "ef.row.together"),
            },
          ]
        : []),
    ],
    why: t(
      push && s.balls[0].q * s.balls[1].q > 0 && push.full < 0
        ? "ef.why.pulled"
        : `ef.why.${kind ?? "none"}`,
    ),
  };
}
