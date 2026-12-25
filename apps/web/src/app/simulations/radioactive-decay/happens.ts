/** What the source does as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/radioactive-decay";

import type { Happens } from "../_screen/types";
import {
  activityOf,
  arrivingOf,
  halfOf,
  lambdaOf,
  rate,
  showsOf,
  significant,
  whole,
  type DecayState,
} from "./model";

export function happensOf(s: DecayState): Happens {
  const half = halfOf(s);
  const lambda = significant(lambdaOf(s), 4);
  const [there, shown] = [arrivingOf(s), showsOf(s)];
  const missed = 1 - shown / there;
  return {
    title: t(s.nuclei <= 200 ? "rd.is.few" : "rd.is.many"),
    formulas: [
      {
        says: t("rd.formula.chance"),
        formula: "λ = 0.693 ÷ T",
        worked: `λ = 0.693 ÷ ${half.toFixed(1)} = ${significant(0.693 / half)} each second`,
      },
      {
        says: t("rd.formula.activity"),
        formula: "A = λ × N",
        worked: `A = ${lambda} × ${s.nuclei} = ${significant(activityOf(s))} each second`,
      },
      {
        says: t("rd.formula.left", { t: (3 * half).toFixed(0) }),
        formula: "N = N₀ × ½ × ½ × ½",
        worked: `N = ${s.nuclei} × ½ × ½ × ½ = ${significant(s.nuclei / 8, 6)}`,
      },
    ],
    rows: [
      { id: "arrive", name: t("rd.row.arrive"), value: rate(there) },
      {
        id: "shows",
        name: t("rd.row.shows"),
        value: rate(shown),
        change: missed > 0.01 ? t("rd.row.missed", { p: (missed * 100).toFixed(0) }) : undefined,
      },
      {
        id: "wander",
        name: t("rd.row.wander"),
        value: t("rd.row.wander.value", {
          n: whole(s.nuclei / 2),
          d: whole(Math.sqrt(s.nuclei) / 2),
        }),
      },
    ],
    why: t(missed > 0.1 ? "rd.why.missed" : s.nuclei <= 200 ? "rd.why.few" : "rd.why.many"),
  };
}
