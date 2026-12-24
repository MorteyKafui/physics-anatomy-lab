/** The gas laws by name: each keeps something as it is, and has its formula. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import { GAS_CONSTANT, GASES } from "@pa/physics";

import type { Cases, Formula, Happens } from "../_screen/types";
import { kelvin, LAWS, pressureOf, readingsOf, startOf, under, type GasState } from "./model";

export const GAS_CASES: Cases<GasState> = {
  label: t("gs.case"),
  options: LAWS.map((law) => ({
    id: law,
    label: t(`gs.case.${law}` as MessageKey),
    set: (s) => under(s, law),
  })),
  now: (s) => s.law,
};

/** Down to a tenth, as they are printed and worked with. */
const tenth = (v: number) => Number(v.toFixed(1));
const numbers = (s: GasState) => ({
  p: tenth(pressureOf(s)),
  v: tenth(s.volume),
  k: Number(kelvin(s.celsius).toFixed(0)),
});

export function happensOf(s: GasState): Happens {
  const [was, now] = [numbers(startOf(s)), numbers(s)];
  const says = (key: string) => t(`gs.formula.${key}` as MessageKey);
  const laws: Partial<Record<GasState["law"], Formula>> = {
    boyle: {
      says: says("boyle"),
      formula: "p₁V₁ = p₂V₂",
      worked: `p₂ = ${was.p} × ${was.v} ÷ ${now.v} = ${((was.p * was.v) / now.v).toFixed(1)} kPa`,
    },
    charles: {
      says: says("charles"),
      formula: "V₁ ÷ T₁ = V₂ ÷ T₂",
      worked: `V₂ = ${was.v} × ${now.k} ÷ ${was.k} = ${((was.v * now.k) / was.k).toFixed(1)} ml`,
    },
    pressure: {
      says: says("pressure"),
      formula: "p₁ ÷ T₁ = p₂ ÷ T₂",
      worked: `p₂ = ${was.p} × ${now.k} ÷ ${was.k} = ${((was.p * now.k) / was.k).toFixed(1)} kPa`,
    },
  };
  // Millimoles and millilitres, so the answer comes in kilopascals.
  const n = Number((readingsOf(s).amount * 1e3).toFixed(3));
  const r = Number(GAS_CONSTANT.toFixed(3));
  const ideal: Formula = {
    says: says("ideal"),
    formula: "p = nRT ÷ V",
    worked: `p = ${n} × ${r} × ${now.k} ÷ ${now.v} = ${((n * r * now.k) / now.v).toFixed(1)} kPa`,
  };
  const speed: Formula = {
    says: says("speed"),
    formula: "v = √(8RT ÷ πM)",
    worked: `v = √(8 × ${r} × ${now.k} ÷ (π × ${GASES[s.gas].molarMass.toFixed(5)})) = ${readingsOf({ ...s, celsius: now.k - 273.15 }).speed.toFixed(0)} m/s`,
  };
  const law = laws[s.law];
  const row = (id: string, before: number, after: number, places: number, unit: string) => {
    const shown = (v: number) => v.toFixed(places);
    const compared = s.law !== "free";
    return {
      id,
      name: t(`gs.row.${id}` as MessageKey),
      value:
        compared && before !== after
          ? `${shown(before)} → ${shown(after)} ${unit}`
          : `${shown(after)} ${unit}`,
      change: !compared
        ? undefined
        : t(before === after ? "gs.row.same" : after > before ? "gs.row.more" : "gs.row.less"),
    };
  };
  return {
    title: t(`gs.case.${s.law}.title` as MessageKey),
    formulas: law ? [law, ideal, speed] : [ideal, speed],
    rows: [
      row("volume", was.v, now.v, 1, "ml"),
      row("kelvin", was.k, now.k, 0, "K"),
      row("pressure", was.p, now.p, 1, "kPa"),
      row("amount", n, n, 3, "mmol"),
      row("speed", readingsOf(startOf(s)).speed, readingsOf(s).speed, 0, "m/s"),
    ],
    why: t(`gs.case.${s.law}.why` as MessageKey),
  };
}
