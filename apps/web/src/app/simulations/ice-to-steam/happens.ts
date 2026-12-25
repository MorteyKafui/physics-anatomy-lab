/** What the heat does with the set-up as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ice-to-steam";

import type { Happens } from "../_screen/types";
import {
  beginsAt,
  bookBoils,
  boils,
  CONSTANTS,
  degrees,
  hottest,
  kilojoules,
  minutes,
  needs,
  type IceState,
} from "./model";

export function happensOf(s: IceState): Happens {
  const n = needs(s);
  const m = (s.mass / 1000).toFixed(3);
  const real = boils(s);
  return {
    title: t(real ? "is.is.boils" : "is.is.never", { t: degrees(hottest(s)) }),
    formulas: [
      {
        says: t("is.formula.melt"),
        formula: "Q = m × L",
        worked: `Q = ${m} × ${CONSTANTS.fusion} = ${kilojoules(n.melting)}`,
      },
      {
        says: t("is.formula.warm"),
        formula: "Q = m × c × Δθ",
        worked: `Q = ${m} × ${CONSTANTS.water} × 100 = ${kilojoules(n.water)}`,
      },
      {
        says: t("is.formula.boil"),
        formula: "Q = m × L",
        worked: `Q = ${m} × ${CONSTANTS.vaporisation} = ${kilojoules(n.boiling)}`,
      },
    ],
    rows: [
      {
        id: "book",
        name: t("is.row.book"),
        value: minutes(bookBoils(s)),
      },
      {
        id: "real",
        name: t("is.row.real"),
        value: real ? minutes(beginsAt(s, "boiling")) : t("is.never"),
      },
      {
        id: "gone",
        name: t("is.row.gone"),
        value: real ? minutes(beginsAt(s, "gone")) : t("is.never"),
      },
    ],
    why: t(!real ? "is.why.never" : s.lagged ? "is.why.lagged" : "is.why.bare"),
  };
}
