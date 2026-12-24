/** What the glass does to the light, with its formulas: a different set for each block. */
import { APEX, THICK } from "@pa/apparatus/glass-and-prism";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";
import { SPEED_OF_LIGHT } from "@pa/physics";

import type { Formula, Happens } from "../_screen/types";
import { aroundOf, indexOf, readingsOf, wavelengthOf, type GlassState } from "./model";

const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
const asin = (v: number) => (Math.asin(v) * 180) / Math.PI;

export function happensOf(s: GlassState): Happens {
  const r = readingsOf(s);
  const says = (key: string) => t(`gp.formula.${key}` as MessageKey);
  // Worked from the numbers as they are printed, so that anyone's calculator agrees.
  const n = Number(indexOf(s).toFixed(3));
  const round = Number(aroundOf(s).toFixed(3));
  const [from, to] = s.shape === "half" ? [n, round] : [round, n];
  const sine = Number(((from * sin(s.angle)) / to).toFixed(4));
  const next = sine > 1 ? undefined : asin(sine);
  const bends: Formula = {
    says: says(s.shape === "half" ? "out" : "in"),
    formula: "n₁ sin i = n₂ sin r",
    worked:
      `sin r = ${from} × sin ${s.angle}° ÷ ${to} = ${sine}, ` +
      (next === undefined ? says("tooBig") : says("so").replace("{r}", next.toFixed(1))),
  };
  const formulas: [Formula, ...Formula[]] = [bends];
  if (s.shape === "half" && n > round)
    formulas.push({
      says: says("critical"),
      formula: "sin c = n₂ ÷ n₁",
      worked: `c = sin⁻¹(${round} ÷ ${n}) = ${asin(round / n).toFixed(1)}°`,
    });
  if (s.shape === "pin")
    formulas.push({
      says: says("depth"),
      formula: "n = real depth ÷ apparent depth",
      worked: `${THICK} ÷ ${n} = ${(THICK / n).toFixed(1)} mm`,
    });
  if (s.shape === "prism" && n > round) {
    const least = 2 * asin((n * sin(APEX / 2)) / round) - APEX;
    const half = Number(((APEX + least) / 2).toFixed(2));
    formulas.push({
      says: says("prism"),
      formula: "n₂ ÷ n₁ = sin ½(A + D) ÷ sin ½A",
      worked: `sin ${half}° ÷ sin ${APEX / 2}° = ${(sin(half) / sin(APEX / 2)).toFixed(3)}`,
    });
  }
  // The light the readings follow goes in, except through the half round's flat face.
  const way = (a: string, b: string, unit: string) =>
    s.shape === "half" ? `${b} → ${a} ${unit}` : `${a} → ${b} ${unit}`;
  const more = (up: string, down: string) =>
    n === round
      ? t("gp.row.same")
      : r.next === undefined
        ? undefined
        : t((s.shape === "half" ? up : down) as MessageKey);
  const speed = (index: number) => (SPEED_OF_LIGHT / index / 1e8).toFixed(2);
  const nm = wavelengthOf(s);
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`gp.row.${id}` as MessageKey),
    value,
    change,
  });
  return {
    title: t(
      (n === round
        ? "gp.happens.gone"
        : r.next === undefined
          ? "gp.happens.trapped"
          : `gp.happens.${s.shape}`) as MessageKey,
    ),
    formulas,
    rows: [
      row(
        "speed",
        way(speed(round), speed(n), "× 10⁸ m/s"),
        more("gp.row.faster", "gp.row.slower"),
      ),
      row(
        "wave",
        way((nm / round).toFixed(0), (nm / n).toFixed(0), "nm"),
        more("gp.row.longer", "gp.row.shorter"),
      ),
      row("frequency", `${(SPEED_OF_LIGHT / (nm * 1e-9) / 1e12).toFixed(0)} THz`, t("gp.row.same")),
    ],
    why: t(
      (n === round
        ? "gp.happens.gone.why"
        : r.next === undefined
          ? "gp.happens.trapped.why"
          : `gp.happens.${s.shape}.why`) as MessageKey,
    ),
  };
}
