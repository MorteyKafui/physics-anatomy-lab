/** The four ways to aim, by name, and the formulas of each. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";

import type { Cases, Formula, Happens } from "../_screen/types";
import { gOf, readingsOf, type LaunchState } from "./model";

const AIMS = { level: 0, low: 30, half: 45, steep: 60 } as const;
export type AimId = keyof typeof AIMS;

export const aimOf = ({ angle }: LaunchState): AimId =>
  angle === 0 ? "level" : angle < 45 ? "low" : angle === 45 ? "half" : "steep";

export const LAUNCH_CASES: Cases<LaunchState> = {
  label: t("pl.case"),
  options: (Object.keys(AIMS) as AimId[]).map((id) => ({
    id,
    label: t(`pl.case.${id}` as MessageKey),
    set: (s) => ({ ...s, angle: AIMS[id] }),
  })),
  now: aimOf,
};

export function happensOf(s: LaunchState): Happens {
  const r = readingsOf(s);
  const aim = aimOf(s);
  const says = (key: string) => t(`pl.formula.${key}` as MessageKey);
  // Worked from the numbers as they are printed, so that anyone's calculator agrees.
  const g = Number(gOf(s).toFixed(2));
  const h = s.height / 100;
  const radians = (s.angle * Math.PI) / 180;
  const along = Number((s.speed * Math.cos(radians)).toFixed(2));
  const up = Number((s.speed * Math.sin(radians)).toFixed(2));
  const time = Number(((up + Math.sqrt(up * up + 2 * g * h)) / g).toFixed(3));
  const far: Formula = {
    says: says("far"),
    formula: "x = uₓ × t",
    worked: `x = ${along} × ${time} = ${(along * time).toFixed(2)} m`,
  };
  const formulas: [Formula, ...Formula[]] =
    aim === "level"
      ? [
          {
            says: says("fall"),
            formula: "t = √(2h ÷ g)",
            worked: `t = √(2 × ${h} ÷ ${g}) = ${time} s`,
          },
          far,
        ]
      : [
          {
            says: says("along"),
            formula: "uₓ = u cos θ",
            worked: `uₓ = ${s.speed} × cos ${s.angle}° = ${along} m/s`,
          },
          {
            says: says("up"),
            formula: "uᵧ = u sin θ",
            worked: `uᵧ = ${s.speed} × sin ${s.angle}° = ${up} m/s`,
          },
          {
            says: says("time"),
            formula: "t = (uᵧ + √(uᵧ² + 2gh)) ÷ g",
            worked: `t = (${up} + √(${up}² + 2 × ${g} × ${h})) ÷ ${g} = ${time} s`,
          },
          far,
          {
            says: says("top"),
            formula: "H = h + uᵧ² ÷ 2g",
            worked: `H = ${h} + ${up}² ÷ (2 × ${g}) = ${(h + (up * up) / (2 * g)).toFixed(2)} m`,
          },
        ];
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`pl.row.${id}` as MessageKey),
    value,
    change,
  });
  return {
    title: t(`pl.case.${aim}.title` as MessageKey),
    formulas,
    rows: [
      row(
        "lands",
        `${r.range.toFixed(2)} m`,
        s.air ? t("pl.row.lands.short", { cm: r.short.toFixed(1) }) : undefined,
      ),
      row("along", `${r.along.toFixed(2)} m/s → ${r.ends.toFixed(2)} m/s`),
      row("landing", `${r.landing.toFixed(2)} m/s`),
    ],
    why: t(`pl.case.${aim}.why` as MessageKey),
  };
}
