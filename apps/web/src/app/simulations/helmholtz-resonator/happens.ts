/** The flask's note worked out twice: from its sizes, and as a weight on a spring made of air. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";
import { helmholtz } from "@pa/physics";

import type { Happens } from "../_screen/types";
import { FLASK, readingsOf, stateOf, type FlaskState } from "./model";

/** A number as it is printed and worked with. */
const as = (v: number, figures = 4) =>
  Number(v.toPrecision(figures))
    .toFixed(12)
    .replace(/\.?0+$/, "");

export function happensOf(s: FlaskState): Happens {
  const r = readingsOf(s);
  const air = helmholtz.airSpring(FLASK, stateOf(s))!;
  const density = as(helmholtz.airDensity(s.temperature)!);
  const [c, A, V, L] = [as(r.speed), as(r.area), as(r.air), as(r.neck)];
  const p = String(helmholtz.STANDARD_PRESSURE);
  const [m, k] = [as(air.mass), as(air.stiffness)];
  const turn = 2 * Math.PI;
  const sizes = (Number(c) / turn) * Math.sqrt(Number(A) / (Number(V) * Number(L)));
  const spring = Math.sqrt(Number(k) / Number(m)) / turn;
  const says = (key: string) => t(`hz.formula.${key}` as MessageKey);
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`hz.row.${id}` as MessageKey),
    value,
    change,
  });
  const kind = r.side === 0 ? "sings" : r.side < 0 ? "below" : "above";
  const off = Math.abs(s.frequency - r.f0);
  return {
    title: t(`hz.happens.${kind}` as MessageKey),
    formulas: [
      {
        says: says("note"),
        formula: "f₀ = (c ÷ 2π) × √(A ÷ (V × L′))",
        worked: `f₀ = (${c} ÷ 2π) × √(${A} ÷ (${V} × ${L})) = ${sizes.toFixed(1)} Hz`,
      },
      {
        says: says("mass"),
        formula: "m = ρ × A × L′",
        worked: `m = ${density} × ${A} × ${L} = ${as(Number(density) * Number(A) * Number(L))} kg`,
      },
      {
        says: says("spring"),
        formula: "k = 1.4 × p × A² ÷ V",
        worked: `k = 1.4 × ${p} × ${A}² ÷ ${V} = ${as((1.4 * Number(p) * Number(A) ** 2) / Number(V))} N/m`,
      },
      {
        says: says("both"),
        formula: "f₀ = √(k ÷ m) ÷ 2π",
        worked: `f₀ = √(${k} ÷ ${m}) ÷ 2π = ${spring.toFixed(1)} Hz`,
      },
    ],
    rows: [
      row("air", `${(r.air * 1e6).toFixed(0)} cm³`),
      row("plug", `${(air.mass * 1e6).toFixed(0)} mg`),
      row(
        "speaker",
        `${s.frequency.toFixed(1)} Hz`,
        r.side === 0 ? t("hz.row.matches") : t("hz.row.off", { f: off.toFixed(1) }),
      ),
    ],
    why: t(`hz.happens.${kind}.why` as MessageKey),
  };
}
