/** The sums of the rule: each weight times its distance, and one side against the other. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/metre-rule";

import type { Formula, Happens } from "../_screen/types";
import { COLOURS, distanceOf, G, readingsOf, wouldBalance, type RuleState } from "./model";

/** A number as it is printed and worked with. */
const as = (v: number, figures: number) => String(Number(v.toPrecision(figures)));
const LOWER = ["₁", "₂", "₃", "₄"] as const;

export function happensOf(s: RuleState): Happens {
  const r = readingsOf(s);
  const g = as(G, 4);
  // Everything with weight in it, from the left end to the right.
  const parts = [
    ...COLOURS.filter((c) => s[c].grams > 0).map((c) => ({
      of: c as string,
      weight: as((s[c].grams / 1000) * Number(g), 4),
      cm: as(distanceOf(s, s[c]), 3),
      way: Math.sign(s[c].at - s.pivot),
    })),
    {
      of: "rule",
      weight: as((r.own.weight / G) * Number(g), 4),
      cm: as(Math.abs(r.centre - s.pivot), 3),
      way: Math.abs(r.centre - s.pivot) < 0.05 ? 0 : Math.sign(r.centre - s.pivot),
    },
  ];
  const side = (way: 1 | -1): Formula => {
    const on = parts.filter((p) => p.way === way);
    const total = on.reduce((sum, p) => sum + Number(p.weight) * Number(p.cm), 0);
    const name = t(way < 0 ? "ru.sum.left" : "ru.sum.right");
    return {
      says: t(way < 0 ? "ru.formula.left" : "ru.formula.right"),
      formula: on.length
        ? `${name} = ${on.map((_, i) => `W${on.length > 1 ? LOWER[i] : ""} × d${on.length > 1 ? LOWER[i] : ""}`).join(" + ")}`
        : `${name} = 0`,
      worked: on.length
        ? `${on.map((p) => `${p.weight} × ${p.cm}`).join(" + ")} = ${total.toFixed(1)} N cm`
        : "0 = 0.0 N cm",
    };
  };
  const heaviest = COLOURS.find((c) => s[c].grams > 0);
  const mass = heaviest ? s[heaviest].grams / 1000 : r.own.weight / G;
  const kind = s.held ? "held" : wouldBalance(s) ? "level" : r.net > 0 ? "right" : "left";
  return {
    title: t(`ru.happens.${kind}` as MessageKey),
    formulas: [
      {
        says: t("ru.formula.weight", { of: t(`ru.of.${heaviest ?? "rule"}` as MessageKey) }),
        formula: "W = m × g",
        worked: `W = ${as(mass, 4)} × ${g} = ${as(Number(as(mass, 4)) * Number(g), 4)} N`,
      },
      side(-1),
      side(1),
    ],
    rows: parts.map((p) => ({
      id: p.of,
      name: t(`ru.row.${p.of}` as MessageKey),
      value: `${p.weight} N, ${p.cm} cm`,
      change: t(p.way === 0 ? "ru.row.none" : p.way > 0 ? "ru.row.right" : "ru.row.left"),
    })),
    why: t(`ru.happens.${kind}.why` as MessageKey),
  };
}
