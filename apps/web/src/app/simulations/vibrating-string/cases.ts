/** The wire in one loop, two, three and more, and the sums of its notes. */
import { SONOMETER_SETUP } from "@pa/apparatus/sonometer";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";

import { snap } from "../_screen/logic";
import type { Cases, Happens } from "../_screen/types";
import {
  driveOf,
  HERTZ,
  LENGTH,
  LOAD,
  loopLength,
  muOf,
  readingsOf,
  type StringState,
} from "./model";

/**
 * The fork's note in n loops: the bridge moved to where that is. If the wire would have to be longer
 * than the box, masses come off until it fits.
 */
export function inLoops(s: StringState, n: number): StringState {
  for (let load = s.load; load >= LOAD.min - 1e-9; load -= LOAD.step) {
    const to = { ...s, load: snap(load, LOAD) };
    const length = loopLength(to, n);
    if (length < LENGTH.min) return s;
    if (length <= LENGTH.max) return { ...to, length: snap(length, LENGTH) };
  }
  return s;
}
/** The generator turned to n times the wire's lowest note. */
export function drivenIn(s: StringState, n: number): StringState {
  const hertz = snap(n * readingsOf(s).f1, HERTZ);
  const to = { ...s, on: true, hertz };
  return readingsOf(to).resonance === n ? to : s;
}

const loops = (n: number, set: (s: StringState, n: number) => StringState, after: string) => ({
  id: `loops${n}`,
  label: t(`vs.case.${n}` as MessageKey),
  set: (s: StringState) => set(s, n),
  after,
});
const now = (s: StringState) => {
  const n = readingsOf(s).resonance;
  return n ? `loops${n}` : undefined;
};
export const FORK_CASES: Cases<StringState> = {
  label: t("vs.case"),
  after: "match",
  options: [loops(1, inLoops, "match"), loops(2, inLoops, "loops"), loops(3, inLoops, "loops")],
  now,
  note: (s) => (inLoops(s, 2).load < s.load ? t("vs.case.note") : ""),
};
export const VIBRATOR_CASES: Cases<StringState> = {
  label: t("vs.case"),
  after: "one",
  options: [1, 2, 3, 4, 5].map((n) => loops(n, drivenIn, n < 3 ? "one" : "three")),
  now,
};

/** A number as it is printed and worked with. */
const as = (v: number, figures: number) => String(Number(v.toPrecision(figures)));

export function happensOf(s: StringState): Happens {
  const r = readingsOf(s);
  const drive = driveOf(s);
  const still = s.shaker === "vibrator" && !s.on;
  // The harmonic its note is nearest to.
  const n = r.resonance || Math.max(1, Math.round(drive / r.f1));
  const kept = 1 - SONOMETER_SETUP.pulleyLoss;
  const g = as(SONOMETER_SETUP.g, 4);
  const mu = as(muOf(s.wire), 4);
  const l = as(s.length / 100, 4);
  const tension = as(s.load * Number(g) * kept, 5);
  const speed = as(Math.sqrt(Number(tension) / Number(mu)), 5);
  const f1 = Number(speed) / (2 * Number(l));
  const says = (key: string) => t(`vs.formula.${key}` as MessageKey);
  const row = (id: string, name: string, value: string, change?: string) => ({
    id,
    name,
    value,
    change,
  });
  const near = (k: number) => (r.resonance === k && !still ? t("vs.row.rings") : undefined);
  const kind = still
    ? "still"
    : r.resonance === 0
      ? "off"
      : r.resonance % 2 === 0
        ? "even"
        : r.resonance === 1
          ? "one"
          : "odd";
  return {
    title: t(`vs.happens.${kind}` as MessageKey, { n }),
    formulas: [
      {
        says: says("tension"),
        formula: "T = M × g × 0.995",
        worked: `T = ${s.load} × ${g} × ${kept} = ${tension} N`,
      },
      {
        says: says("speed"),
        formula: "v = √(T ÷ μ)",
        worked: `v = √(${tension} ÷ ${mu}) = ${speed} m/s`,
      },
      {
        says: says("note"),
        formula: "fₙ = n × v ÷ (2 × l)",
        worked: `f = ${n} × ${speed} ÷ (2 × ${l}) = ${(n * f1).toFixed(1)} Hz`,
      },
    ],
    rows: [
      row("drive", t(`vs.row.${s.shaker}` as MessageKey), `${drive.toFixed(1)} Hz`),
      ...[1, 2, 3, 4].map((k) =>
        row(
          `f${k}`,
          k === 1 ? t("vs.row.lowest") : t("vs.row.harmonic", { n: k }),
          `${(k * r.f1).toFixed(1)} Hz`,
          near(k),
        ),
      ),
      row("loop", t("vs.row.loop"), `${(s.length / n).toFixed(1)} cm`),
    ],
    why: t(`vs.happens.${kind}.why` as MessageKey, { n }),
  };
}
