/** What the circuit does with the set-up as it is: the formulas with the visitor's numbers. */
import { hasCan, hasCoil } from "@pa/apparatus/ac-circuit";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ac-circuit";

import type { Formula, Happens } from "../_screen/types";
import {
  allOhms,
  answerOf,
  lagOf,
  milliamps,
  ohmsText,
  reactanceOf,
  significant,
  stepOf,
  type AcState,
} from "./model";

export function happensOf(s: AcState): Happens {
  const a = answerOf(s);
  const x = reactanceOf(s);
  const step = stepOf(s);
  const lag = Math.abs(Math.round(lagOf(s)));
  const four = (v: number) => significant(v, 4);
  const [coil, can] = [hasCoil(s.parts), hasCan(s.parts)];
  const reactance: Formula = {
    says: t(`ac.formula.${s.parts}`),
    formula:
      coil && can ? "X = 2πfL − 1 ÷ (2πfC)" : coil ? "X = 2πfL" : can ? "X = −1 ÷ (2πfC)" : "X = 0",
    worked:
      coil && can
        ? `X = ${four(a.coilReactance)} − ${four(a.capacitorReactance)} = ${ohmsText(x)}`
        : coil
          ? `X = 2π × ${s.hertz} × ${(s.henries / 1000).toFixed(3)} = ${ohmsText(x)}`
          : can
            ? `X = −1 ÷ (2π × ${s.hertz} × ${(s.farads / 1e6).toFixed(6)}) = ${ohmsText(x)}`
            : "X = 0 Ω",
  };
  return {
    title: t(`ac.is.${step}`),
    formulas: [
      reactance,
      {
        says: t(coil ? "ac.formula.impedance.own" : "ac.formula.impedance", {
          r: s.ohms,
          own: (allOhms(s) - s.ohms).toFixed(2),
        }),
        formula: "Z = √(R² + X²)",
        worked: `Z = √(${allOhms(s).toFixed(2)}² + ${four(Math.abs(x))}²) = ${ohmsText(a.impedance)}`,
      },
      {
        says: t("ac.formula.current"),
        formula: "I = V ÷ Z",
        worked: `I = ${s.volts} ÷ ${four(a.impedance)} = ${significant(a.current)} A`,
      },
    ],
    rows: [
      { id: "current", name: t("ac.row.current"), value: milliamps(a.current) },
      {
        id: "peak",
        name: t("ac.row.peak"),
        value: milliamps(a.current * Math.SQRT2),
        change: t("ac.row.peak.change"),
      },
      { id: "step", name: t("ac.row.step"), value: t(`ac.step.${step}`, { d: lag }) },
    ],
    why: t(s.parts === "all" ? `ac.why.all.${step}` : `ac.why.${s.parts}`),
  };
}
