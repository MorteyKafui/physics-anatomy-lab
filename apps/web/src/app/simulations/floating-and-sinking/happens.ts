/** What holds the block up as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/floating-and-sinking";

import type { Happens } from "../_screen/types";
import {
  asideOf,
  densityOf,
  FLUID,
  G,
  hungOf,
  isOf,
  massOf,
  newtons,
  wouldFloat,
  type FloatState,
} from "./model";

export function happensOf(s: FloatState): Happens {
  const h = hungOf(s);
  const is = isOf(s);
  const fluid = FLUID[s.liquid];
  return {
    title: t(`fl.is.${is}`),
    formulas: [
      {
        says: t("fl.formula.weight"),
        formula: "W = m × g",
        worked: `W = ${(massOf(s) / 1000).toFixed(4)} × ${G} = ${newtons(h.weight)}`,
      },
      {
        says: t("fl.formula.upthrust"),
        formula: "U = ρ × V × g",
        worked: `U = ${(fluid * 1000).toFixed(0)} × ${(asideOf(s) / 1e6).toFixed(7)} × ${G} = ${newtons(h.upthrust)}`,
      },
      {
        says: t("fl.formula.pull"),
        formula: "T = W − U",
        worked: `T = ${h.weight.toFixed(3)} − ${h.upthrust.toFixed(3)} = ${newtons(h.pull)}`,
      },
    ],
    rows: [
      {
        id: "under",
        name: t("fl.row.under"),
        value: `${((h.under / s.height) * 100).toFixed(0)}%`,
      },
      {
        id: "density",
        name: t("fl.row.density"),
        value: t("fl.row.density.value", {
          d: densityOf(s).toFixed(2),
          l: fluid.toFixed(2),
        }),
        change: t(wouldFloat(s) ? "fl.row.less" : "fl.row.more"),
      },
    ],
    why: t(is === "out" && wouldFloat(s) ? "fl.why.out.light" : `fl.why.${is}`),
  };
}
