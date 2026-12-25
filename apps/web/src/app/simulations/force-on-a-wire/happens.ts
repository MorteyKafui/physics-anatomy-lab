/** The force on the wire as it lies: the formula with the visitor's numbers, beside the truth. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/force-on-a-wire";

import type { Happens } from "../_screen/types";
import {
  fieldOf,
  forceOf,
  formulaOf,
  G,
  gramsOf,
  gramsText,
  mN,
  significant,
  wayOf,
  type WireState,
} from "./model";

export function happensOf(s: WireState): Happens {
  const b = significant(fieldOf(s.gap) * 1e3, 4);
  const [i, l] = [Math.abs(s.current), (s.wire / 100).toFixed(3)];
  const [full, formula] = [Math.abs(forceOf(s)), Math.abs(formulaOf(s))];
  const way = wayOf(s);
  const share = formula === 0 ? 1 : full / formula;
  return {
    title: t(`fw.is.${way}`),
    formulas: [
      {
        says: t("fw.formula.force"),
        formula: "F = B × I × L × sin θ",
        worked: `F = ${b} × ${i} × ${l} × ${Math.sin((s.angle * Math.PI) / 180).toFixed(4)} = ${mN(formula)}`,
      },
      {
        says: t("fw.formula.balance"),
        formula: "m = F ÷ g",
        worked: `m = ${significant(full * 1e3, 4)} ÷ ${G} = ${gramsText(Math.abs(gramsOf(s)))}`,
      },
    ],
    rows: [
      {
        id: "force",
        name: t("fw.row.force"),
        value: mN(full),
        change:
          way === "none"
            ? undefined
            : Math.abs(share - 1) < 0.02
              ? t("fw.row.same")
              : t("fw.row.share", { p: (share * 100).toFixed(0) }),
      },
      { id: "wire", name: t("fw.row.wire"), value: t(`fw.way.${way}`) },
      {
        id: "magnets",
        name: t("fw.row.magnets"),
        value: t(way === "up" ? "fw.way.down" : way === "down" ? "fw.way.up" : "fw.way.none"),
      },
    ],
    why: t(
      s.current === 0
        ? "fw.why.off"
        : way === "none"
          ? "fw.why.along"
          : s.wire > 6
            ? "fw.why.long"
            : "fw.why.force",
    ),
  };
}
