/** The things a trolley on a ramp can do, by name, and pulled along a level track; and the forces and formulas of each. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import { trolleyForces, type TrolleyWay } from "@pa/physics";

import type { Cases, Formula, Happens } from "../_screen/types";
import {
  rampOf,
  readingsOf,
  RUBBING,
  runOf,
  START_PULLED,
  trolleyOf,
  WHEELS,
  type TrolleyState,
} from "./model";

export const WAYS = ["down", "back", "held", "stops", "pulled"] as const;
export type Doing = (typeof WAYS)[number] | "top";

export function doingOf(s: TrolleyState): Doing {
  if (s.pulled) return "pulled";
  const { how } = runOf(s);
  if (how === "top") return "top";
  if (how === "stopped") return s.push ? "stops" : "held";
  return s.push ? "back" : "down";
}

/** Changes no more than the case needs, and never makes the ramp steeper. */
export function putAt(was: TrolleyState, doing: (typeof WAYS)[number]): TrolleyState {
  if (doingOf(was) === doing) return was;
  if (doing === "pulled")
    return { ...was, pulled: true, push: 0, start: Math.min(was.start, START_PULLED.max) };
  const s = { ...was, pulled: false };
  if (doingOf(s) === doing) return s;
  const felt = { ...s, surface: "felt", slope: Math.min(s.slope, 7) } as const;
  if (doing === "held") return { ...felt, push: 0 };
  const low = { start: 150, push: 1 };
  if (doing === "stops") return { ...felt, ...low };
  const rolls = { ...s, surface: "wheels" } as const;
  if (doing === "down") return { ...rolls, push: 0 };
  // Gently enough to turn before the top, whatever the slope.
  const push = Math.floor(Math.sqrt(2 * readingsOf(rolls).slowing) * 10) / 10;
  return { ...rolls, start: low.start, push: Math.min(2, Math.max(0.1, push)) };
}

export const TROLLEY_CASES: Cases<TrolleyState> = {
  label: t("tr.case"),
  options: WAYS.map((id) => ({
    id,
    label: t(`tr.case.${id}` as MessageKey),
    set: (s) => putAt(s, id),
  })),
  now: doingOf,
};

export const forcesOf = (s: TrolleyState, way: TrolleyWay) =>
  trolleyForces(trolleyOf(s), rampOf(s), way);

const n3 = (v: number) => Math.abs(v).toFixed(3);

export function happensOf(s: TrolleyState): Happens {
  const doing = doingOf(s);
  const way: TrolleyWay = doing === "down" ? "down" : doing === "held" ? "still" : "up";
  const f = forcesOf(s, way);
  const { mass } = trolleyOf(s);
  const mu = RUBBING[s.surface];
  const says = (key: string) => t(`tr.formula.${key}` as MessageKey);
  const rubs: Formula = {
    says: says("rubs"),
    formula: "F = μ × N",
    worked: `F = ${mu.moving} × ${n3(f.normal)} = ${n3(f.friction)} N`,
  };
  const sum = `${n3(f.along)} ${way === "up" ? "+" : "−"} ${n3(f.friction)}`;
  const a = Math.abs(f.acceleration);
  const motion: Formula = {
    says: says(way === "up" ? "slows" : "gains"),
    formula: `a = (mg sin θ ${way === "up" ? "+" : "−"} F) ÷ (m + ½w)`,
    worked: `a = (${sum}) ÷ (${mass} + ${WHEELS / 2}) = ${a.toFixed(2)} m/s²`,
  };
  const far = 1.8 - s.start / 100;
  const formulas: [Formula, ...Formula[]] =
    way === "still"
      ? [
          { says: says("needs"), formula: "F = mg sin θ", worked: `F = ${n3(f.friction)} N` },
          {
            says: says("most"),
            formula: "Fₘ = μₛ × N",
            worked: `Fₘ = ${mu.holding} × ${n3(f.normal)} = ${n3(f.most)} N`,
          },
        ]
      : [
          rubs,
          motion,
          way === "down"
            ? {
                says: says("speed"),
                formula: "v² = 2as",
                worked: `v = √(2 × ${a.toFixed(2)} × ${far.toFixed(2)}) = ${readingsOf(s).last.toFixed(2)} m/s`,
              }
            : {
                says: says("rise"),
                formula: "s = u² ÷ 2a",
                worked: `s = ${s.push}² ÷ (2 × ${a.toFixed(2)}) = ${(s.push ** 2 / (2 * a)).toFixed(2)} m`,
              },
        ];
  const row = (id: string, value: number, change?: string) => ({
    id,
    name: t(`tr.row.${id}` as MessageKey),
    value: `${n3(value)} N`,
    change,
  });
  const toward = (v: number) =>
    v === 0 ? undefined : t(v > 0 ? "tr.toward.down" : "tr.toward.up");
  return {
    title: t(`tr.case.${doing}.title` as MessageKey),
    formulas,
    rows: [
      row("weight", f.weight),
      row("along", f.along, toward(f.along)),
      row("normal", f.normal),
      row("friction", f.friction, toward(f.friction)),
      ...(way === "still" ? [] : [row("grip", f.grip, toward(f.grip))]),
      row("resultant", f.resultant, toward(f.resultant)),
    ],
    why: t(`tr.case.${doing}.why` as MessageKey),
  };
}
