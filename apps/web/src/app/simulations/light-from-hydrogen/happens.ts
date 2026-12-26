/** What light the jump gives, and where to find it: the formulas with the visitor's numbers. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/light-from-hydrogen";

import type { Happens } from "../_screen/types";
import {
  angleOf,
  degrees,
  electronvolts,
  energyOf,
  kindOf,
  levelOf,
  lineOf,
  nanometres,
  onWire,
  wavelengthOf,
  type HydrogenState,
} from "./model";

export function happensOf(s: HydrogenState): Happens {
  const [energy, nm] = [energyOf(s), wavelengthOf(s)];
  const kind = kindOf(nm);
  const angle = angleOf(nm, s.lines);
  const wire = onWire(s);
  const deepest = -levelOf(s, 1);
  return {
    title: t(`lh.is.${kind}`, { a: s.from, b: s.to }),
    formulas: [
      {
        says: t("lh.formula.energy", { a: s.from, b: s.to }),
        formula: "E = 13.6 × (1 ÷ n₂² − 1 ÷ n₁²)",
        worked: `E = ${deepest.toFixed(4)} × (1 ÷ ${s.to * s.to} − 1 ÷ ${s.from * s.from}) = ${electronvolts(energy)}`,
      },
      {
        says: t("lh.formula.wave"),
        formula: "λ = h × c ÷ E",
        worked: `λ = 1239.84 ÷ ${energy.toFixed(5)} = ${nanometres(nm)}`,
      },
      {
        says: t("lh.formula.grating", { n: s.lines }),
        formula: "sin θ = λ ÷ d",
        worked: `sin θ = ${nm.toFixed(2)} ÷ ${(1e6 / s.lines).toFixed(2)} = ${(nm / (1e6 / s.lines)).toFixed(4)}`,
      },
    ],
    rows: [
      {
        id: "angle",
        name: t("lh.row.angle"),
        value: Number.isNaN(angle) ? t("lh.row.angle.none") : degrees(angle),
        change: kind === "seen" ? undefined : t("lh.row.unseen"),
      },
      {
        id: "wire",
        name: t("lh.row.wire"),
        value: wire
          ? t("lh.row.wire.value", { nm: nanometres(wire.wavelength), n: wire.from })
          : t("lh.row.wire.none"),
      },
      {
        id: "shift",
        name: t("lh.row.shift"),
        value: `${(lineOf({ heavy: false }, s.from, s.to) - lineOf({ heavy: true }, s.from, s.to)).toFixed(3)} nm`,
      },
    ],
    why: t(s.to === 1 ? "lh.why.one" : s.to === 2 ? "lh.why.two" : "lh.why.more"),
  };
}
