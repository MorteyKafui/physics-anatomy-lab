/** What the fields do to the beam as it is: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electron-beam";
import { simpleSpeed } from "@pa/physics";

import type { Happens } from "../_screen/types";
import {
  electricOf,
  isOf,
  magneticOf,
  millimetres,
  pushesOf,
  radiusOf,
  riseOf,
  speedOf,
  speedText,
  type BeamState,
} from "./model";

/** In 10⁻¹⁵ N. */
const tiny = (f: number) => (f * 1e15).toFixed(2).replace("-", "−");

export function happensOf(s: BeamState): Happens {
  const is = isOf(s);
  const push = pushesOf(s);
  const [e, b] = [Math.abs(electricOf(s)), Math.abs(magneticOf(s))];
  const v = speedOf(s);
  const radius = radiusOf(s);
  return {
    title: t(`eb.is.${is}`),
    formulas: [
      {
        says: t("eb.formula.speed"),
        formula: "v = √(2 × e × V ÷ m)",
        // e/m is 1.7588 × 10¹¹ C/kg, so with V in kV the root of 3.5176 × V is v in 10⁷ m/s.
        worked: `v = √(3.5176 × ${s.gun.toFixed(1)}) = ${speedText(simpleSpeed(s.gun * 1e3))}`,
      },
      {
        says: t("eb.formula.electric"),
        formula: "F = e × E",
        worked: `F = 0.16022 × ${(e / 1e3).toFixed(2)} = ${tiny(Math.abs(push.electric))} × 10⁻¹⁵ N`,
      },
      {
        says: t("eb.formula.magnetic"),
        formula: "F = B × e × v",
        worked: `F = ${(b * 1e3).toFixed(3)} × 0.16022 × ${(v / 1e6).toFixed(2)} = ${tiny(Math.abs(push.magnetic))} × 10⁻¹⁵ N`,
      },
    ],
    rows: [
      {
        id: "electric",
        name: t("eb.row.electric"),
        value: t(s.plates === 0 ? "eb.way.none" : s.plates > 0 ? "eb.way.up" : "eb.way.down"),
      },
      {
        id: "magnetic",
        name: t("eb.row.magnetic"),
        value: t(s.current === 0 ? "eb.way.none" : s.current > 0 ? "eb.way.down" : "eb.way.up"),
      },
      {
        id: "radius",
        name: t("eb.row.radius"),
        value: Number.isFinite(radius) ? `${(radius * 100).toFixed(1)} cm` : t("eb.way.none"),
      },
      { id: "rise", name: t("eb.row.rise"), value: millimetres(riseOf(s)) },
    ],
    why: t(
      is === "balanced"
        ? "eb.why.balanced"
        : s.plates !== 0 && s.current !== 0
          ? "eb.why.both"
          : s.current !== 0
            ? "eb.why.magnetic"
            : s.plates !== 0
              ? "eb.why.electric"
              : "eb.why.straight",
    ),
  };
}
