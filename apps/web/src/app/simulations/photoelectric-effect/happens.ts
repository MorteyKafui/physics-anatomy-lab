/** What the light does with the set-up as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/photoelectric-effect";

import type { Happens } from "../_screen/types";
import {
  electronvolts,
  formulaStops,
  frees,
  frequencyOf,
  isOf,
  leftOf,
  photonOf,
  PLANCK,
  stopsAt,
  thresholdOf,
  volts,
  workOf,
  type PhotoState,
} from "./model";

export function happensOf(s: PhotoState): Happens {
  const is = isOf(s);
  const photon = photonOf(s);
  const work = workOf(s);
  const out = frees(s);
  return {
    title: t(`pe.is.${is}`),
    formulas: [
      {
        says: t("pe.formula.photon"),
        formula: "E = h × f",
        worked: `E = ${PLANCK.toFixed(4)} × ${frequencyOf(s.wavelength).toFixed(3)} = ${electronvolts(photon)}`,
      },
      {
        says: t(out ? "pe.formula.left" : "pe.formula.short"),
        formula: "Eₘ = h × f − φ",
        worked: `Eₘ = ${photon.toFixed(3)} − ${work.toFixed(2)} = ${electronvolts(photon - work)}`,
      },
    ],
    rows: [
      {
        id: "threshold",
        name: t("pe.row.threshold"),
        value: `${thresholdOf(s).toFixed(0)} nm`,
      },
      { id: "left", name: t("pe.row.left"), value: out ? electronvolts(leftOf(s)) : t("pe.none") },
      {
        id: "stops",
        name: t("pe.row.stops"),
        value: out ? volts(stopsAt(s)) : t("pe.none"),
        change:
          out && Math.abs(stopsAt(s) - formulaStops(s)) > 0.005
            ? t("pe.row.stops.formula", { v: volts(formulaStops(s)) })
            : undefined,
      },
    ],
    why: t(s.collector === "copper" && out ? "pe.why.copper" : `pe.why.${is}`),
  };
}
