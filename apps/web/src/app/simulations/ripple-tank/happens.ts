/** What happens in each look: its formulas, worked with the numbers as they are printed, and why. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";
import { RIPPLE_WATER } from "@pa/physics";

import type { Formula, Happens } from "../_screen/types";
import {
  bendingOf,
  edgeOf,
  makerOf,
  overOf,
  pastBarrier,
  readingsOf,
  type RippleState,
} from "./model";

/** A number as it is printed and worked with. */
const as = (v: number, places: number) => String(Number(v.toFixed(places)));
const degrees = (sine: number) => (Math.asin(sine) * 180) / Math.PI;

/** Which of the ways to put it this set-up is. */
export function kindOf(s: RippleState): string {
  if (!s.on) return "off";
  const { waves } = readingsOf(s);
  const meets = (far: number) => {
    const off = Math.abs(far - Math.round(far));
    return off < 0.12 ? "loud" : off > 0.38 ? "quiet" : "between";
  };
  if (s.look === "meet") return s.source === "two" ? `two.${meets(waves!)}` : s.source;
  if (s.look === "bounce") return s.wall !== "flat" ? s.wall : s.turn < 3 ? "facing" : "flat";
  if (s.look === "bend") return overOf(s) >= s.depth ? "level" : s.slant < 1 ? "straight" : "bend";
  if (s.gaps === 2) return pastBarrier(s) ? `gaps.${meets(waves!)}` : "gaps";
  return edgeOf(s) === undefined ? "ring" : "beam";
}

export function happensOf(s: RippleState): Happens {
  const kind = kindOf(s);
  const r = readingsOf(s);
  const length = as(r.wave.length * 100, 2);
  const speed = as(r.wave.speed * 100, 1);
  const says = (key: string) => t(`rk.formula.${key}` as MessageKey);
  const formulas: Formula[] = [];
  const row = (id: string, value: string, change?: MessageKey) => ({
    id,
    name: t(`rk.row.${id}` as MessageKey),
    value,
    change: change && t(change),
  });
  const rows: Happens["rows"][number][] = [];

  if (r.ways && r.waves !== undefined && (s.look === "meet" || pastBarrier(s))) {
    const [far, near] = [Math.max(...r.ways), Math.min(...r.ways)].map((v) => as(v, 1));
    formulas.push({
      says: says(s.look === "meet" ? "ways" : "waysGaps"),
      formula: "n = (r₂ − r₁) ÷ λ",
      worked: `n = (${far} − ${near}) ÷ ${length} = ${((Number(far) - Number(near)) / Number(length)).toFixed(2)}`,
    });
  }
  if (s.look === "bounce")
    formulas.push(
      s.wall === "flat"
        ? { says: says("bounce"), formula: "r = i", worked: `r = i = ${s.turn}°` }
        : {
            says: says(s.wall),
            formula: "F = R ÷ 2",
            worked: `F = ${s.radius} ÷ 2 = ${as(s.radius / 2, 1)} cm`,
          },
    );
  if (s.look === "bend") {
    const { shallow, out } = bendingOf(s);
    const [two, slow] = [as(shallow.length * 100, 2), as(shallow.speed * 100, 1)];
    const sine = as(Math.sin((s.slant * Math.PI) / 180), 4);
    const bent = as((Number(sine) * Number(two)) / Number(length), 4);
    const after = (out * 180) / Math.PI;
    formulas.push({
      says: says("bend"),
      formula: "sin r = sin i × λ₂ ÷ λ₁",
      worked: t("rk.worked.bend", {
        sum: `${sine} × ${two} ÷ ${length} = ${bent}`,
        r: degrees(Number(bent)).toFixed(1),
      }),
    });
    const less = overOf(s) < s.depth;
    rows.push(
      row("often", `${s.frequency} Hz`, "rk.same"),
      row("goes", `${speed} → ${slow} cm/s`, less ? "rk.slower" : "rk.same"),
      row("length", `${length} → ${two} cm`, less ? "rk.shorter" : "rk.same"),
      row(
        "way",
        `${s.slant}° → ${after.toFixed(1)}°`,
        less && s.slant > 0 ? "rk.nearer" : "rk.same",
      ),
    );
  }
  if (s.look === "spread" && s.gaps === 1) {
    const share = as(Number(length) / s.width, 3);
    formulas.push({
      says: says("gap"),
      formula: "sin θ = λ ÷ a",
      worked: t(Number(share) < 1 ? "rk.worked.gap" : "rk.worked.gapNone", {
        sum: `${length} ÷ ${s.width} = ${share}`,
        angle: Number(share) < 1 ? degrees(Number(share)).toFixed(1) : "",
      }),
    });
  }

  // How long the waves are follows from how fast they go; how fast, from the water itself.
  const metres = as(r.wave.length, 4);
  const [skin, heavy] = [RIPPLE_WATER.tension, RIPPLE_WATER.density];
  const quick = (Number(metres) * 9.81) / 6.283 + (6.283 * skin) / (heavy * Number(metres));
  const depth = as(s.depth / 1000, 4);
  const v = Math.sqrt(quick * Math.tanh((6.283 * Number(depth)) / Number(metres)));
  formulas.push(
    {
      says: says("length"),
      formula: "λ = v ÷ f",
      worked: `λ = ${speed} ÷ ${s.frequency} = ${(Number(speed) / s.frequency).toFixed(2)} cm`,
    },
    {
      says: says("speed"),
      formula: "v = √((gλ ÷ 2π + 2πσ ÷ ρλ) × tanh(2πd ÷ λ))",
      worked: `v = √((9.81 × ${metres} ÷ 6.283 + 6.283 × ${skin} ÷ (${heavy} × ${metres})) × tanh(6.283 × ${depth} ÷ ${metres})) = ${v.toFixed(3)} m/s`,
    },
  );
  if (s.look !== "bend") {
    rows.push(
      row("often", `${s.frequency} Hz`),
      row("goes", `${speed} cm/s`),
      row("length", `${length} cm`),
    );
    if (r.quiet !== undefined) rows.push(row("quiet", String(r.quiet)));
    rows.push(row(makerOf(s) === "two" ? "level2" : "level", `${(r.level * 100).toFixed(0)}%`));
  }
  return {
    title: t(`rk.happens.${kind}` as MessageKey),
    formulas: formulas as unknown as Happens["formulas"],
    rows,
    why: t(`rk.happens.${kind}.why` as MessageKey),
  };
}
