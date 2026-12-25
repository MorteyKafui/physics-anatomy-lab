/** What the coil does with the set-up as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/magnet-and-coil";

import type { Happens } from "../_screen/types";
import {
  AREA,
  generatorPeak,
  hardestPush,
  milliamps,
  millinewtons,
  ohmsOf,
  peakCurrent,
  peakOf,
  significant,
  steepest,
  volts,
  type CoilState,
} from "./model";

export function happensOf(s: CoilState): Happens {
  if (s.look === "turn") {
    const peak = generatorPeak(s);
    return {
      title: t(s.split ? "mc.is.direct" : "mc.is.alternating"),
      formulas: [
        {
          says: t("mc.formula.generator"),
          formula: "E₀ = N × B × A × 2πf",
          worked: `E₀ = ${s.loops} × ${(s.field / 1000).toFixed(3)} × ${AREA.toFixed(4)} × 2π × ${s.rate.toFixed(1)} = ${volts(peak)}`,
        },
      ],
      rows: [
        { id: "peak", name: t("mc.row.peak"), value: volts(peak) },
        {
          id: "often",
          name: t("mc.row.often"),
          value: t("mc.row.often.value", { n: (s.split ? 2 : 1) * s.rate }),
        },
        { id: "way", name: t("mc.row.way"), value: t(s.split ? "mc.way.one" : "mc.way.both") },
      ],
      why: t(s.split ? "mc.why.split" : "mc.why.turn"),
    };
  }
  const peak = peakOf(s);
  const quick = steepest() * s.speed * 1e3;
  const ohms = ohmsOf(s.turns);
  return {
    title: t(s.open ? "mc.is.open" : "mc.is.closed"),
    formulas: [
      {
        says: t("mc.formula.emf", { r: significant(quick, 4) }),
        formula: "E = −N × ΔΦ ÷ Δt",
        worked: `E = ${s.turns} × ${significant(quick, 4)} ÷ 1000 = ${volts(peak)}`,
      },
      {
        says: t(s.open ? "mc.formula.current.open" : "mc.formula.current"),
        formula: "I = E ÷ R",
        worked: s.open
          ? `I = 0`
          : `I = ${significant(peak * 1e3, 4)} ÷ ${ohms.toFixed(2)} = ${milliamps(peak / ohms)}`,
      },
    ],
    rows: [
      { id: "emf", name: t("mc.row.emf"), value: volts(peak) },
      { id: "current", name: t("mc.row.current"), value: milliamps(peakCurrent(s)) },
      { id: "push", name: t("mc.row.push"), value: millinewtons(hardestPush(s)) },
      {
        id: "pole",
        name: t("mc.row.pole"),
        value: t(s.open ? "mc.pole.none" : s.south ? "mc.pole.south" : "mc.pole.north"),
      },
    ],
    why: t(s.open ? "mc.why.open" : "mc.why.push"),
  };
}
