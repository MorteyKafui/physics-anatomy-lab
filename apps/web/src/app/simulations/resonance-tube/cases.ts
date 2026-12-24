/** The booms by number, one press away, and the formulas of the closed and the open tube. */
import { RESONANCE_TUBE_SETUP } from "@pa/apparatus/resonance-tube";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";

import type { Cases, Happens } from "../_screen/types";
import { at, readingsOf, resonancesOf, type TubeBench, type TubeState } from "./model";

const BOOMS = [1, 2, 3] as const;

export const TUBE_CASES: Cases<TubeBench> = {
  label: t("rt.case"),
  // The first is to be found by hand.
  after: "first",
  options: BOOMS.map((n) => ({
    id: String(n),
    label: t(`rt.case.${n}` as MessageKey),
    set: (s) => at(s, n),
  })),
  now: (s) => {
    const { resonance } = readingsOf(s);
    return resonance ? String(resonance) : undefined;
  },
  note: (s) => {
    const here = resonancesOf(s).map(([n]) => n);
    return BOOMS.every((n) => here.includes(n)) ? "" : t("rt.case.none", { n: here.length });
  },
};

const degrees = (radians: number) => (radians * 180) / Math.PI;

export function happensOf(s: TubeState): Happens {
  const r = readingsOf(s);
  // The boom it is at, or the first that this tube can have.
  const n = r.resonance || resonancesOf(s)[0]?.[0] || 1;
  // Worked from the numbers as they are printed, so that anyone's calculator agrees.
  const v = Number(r.speed.toFixed(1));
  const lambda = Number((v / s.fork).toFixed(4));
  const e = Number((0.6 * RESONANCE_TUBE_SETUP.radius).toFixed(3));
  const says = (key: string) => t(`rt.formula.${key}` as MessageKey);
  const odd = 2 * n - 1;
  const { late, builds } = r.echoes ?? { late: Number.NaN, builds: Number.NaN };
  const share = (s.airColumn / 100 + (s.open ? 2 : 1) * r.e) / r.lambda;
  const off = degrees(late);
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`rt.row.${id}` as MessageKey),
    value,
    change,
  });
  return {
    title: t(r.resonance ? "rt.happens.boom" : "rt.happens.between"),
    formulas: [
      {
        says: says("wave"),
        formula: "λ = v ÷ f",
        worked: `λ = ${v} ÷ ${s.fork} = ${lambda} m`,
      },
      s.open
        ? {
            says: says("open"),
            formula: "L = nλ ÷ 2 − 2e",
            worked: `L = ${n} × ${lambda} ÷ 2 − 2 × ${e} = ${((n * lambda) / 2 - 2 * e).toFixed(3)} m`,
          }
        : {
            says: says("closed"),
            formula: "L = (2n − 1)λ ÷ 4 − e",
            worked: `L = ${odd} × ${lambda} ÷ 4 − ${e} = ${((odd * lambda) / 4 - e).toFixed(3)} m`,
          },
    ],
    rows: [
      row("share", `${share.toFixed(3)} λ`),
      row(
        "late",
        Math.abs(off) < 0.5
          ? t("rt.row.step")
          : t(off > 0 ? "rt.row.behind" : "rt.row.ahead", { deg: Math.abs(off).toFixed(0) }),
      ),
      row(
        "builds",
        t("rt.row.times", { n: builds.toFixed(1) }),
        t(builds > 1 ? "rt.row.grow" : "rt.row.cancel"),
      ),
    ],
    why: t(s.open ? "rt.happens.open.why" : "rt.happens.closed.why"),
  };
}
