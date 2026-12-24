/** The stripes and spots by their number, and the sums of wherever the light meter is. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";

import { snap } from "../_screen/logic";
import type { Cases, Formula, Happens } from "../_screen/types";
import {
  lightOf,
  placeOf,
  placesOf,
  readingsOf,
  spotsOf,
  stripeAt,
  withPlace,
  type SlitsState,
} from "./model";

/** Each named place: how many waves longer one path is there. */
const STRIPES = [
  ["middle", 0],
  ["dark1", 0.5],
  ["bright1", 1],
  ["dark2", 1.5],
  ["bright2", 2],
] as const;
const SPOTS = [
  ["middle", 0],
  ["spot1", 1],
  ["spot2", 2],
  ["spot3", 3],
] as const;

const reaches = (s: SlitsState, n: number) => {
  const at = stripeAt(s, n);
  return at !== undefined && at <= placesOf(s).max;
};
/** As many slits open as the place needs: a dark one half a wave out is two slits' own. */
const opened = (s: SlitsState, n: number): SlitsState =>
  s.slide === "slits" && ((n % 1 !== 0 && s.count !== 2) || (n > 0 && s.count === 1))
    ? { ...s, count: 2 }
    : s;
const goTo = (s: SlitsState, n: number): SlitsState => {
  const to = opened({ ...s, on: true }, n);
  return reaches(to, n) ? withPlace(to, snap(stripeAt(to, n)!, placesOf(to))) : s;
};
const nearest =
  (places: readonly (readonly [string, number])[]) =>
  (s: SlitsState): string | undefined => {
    if (!s.on) return undefined;
    const { step } = placesOf(s);
    return places.find(
      ([, n]) =>
        opened(s, n) === s &&
        reaches(s, n) &&
        Math.abs(Math.abs(placeOf(s)) - stripeAt(s, n)!) <= step / 2 + 1e-9,
    )?.[0];
  };
/** Its light is where one slit, or one gap, sends almost none. */
const missing = (s: SlitsState, n: number) =>
  readingsOf(withPlace(opened(s, n), stripeAt(s, n) ?? 0)).alone < 0.01;

export const STRIPE_CASES: Cases<SlitsState> = {
  label: t("ls.case"),
  // Both kinds are things to find first.
  after: "dark",
  options: STRIPES.map(([id, n]) => ({
    id,
    label: t(`ls.case.${id}` as MessageKey),
    set: (s) => goTo(s, n),
    ...(n >= 1 && n % 1 === 0 ? { after: "bright" } : {}),
  })),
  now: nearest(STRIPES),
  note: (s) => {
    if (!reaches(s, 2)) return t("ls.case.off");
    const gone = [1, 2].find((n) => missing(s, n));
    return gone === undefined ? "" : t("ls.case.missing", { n: gone });
  },
};
export const SPOT_CASES: Cases<SlitsState> = {
  label: t("ls.gr.case"),
  after: "first",
  options: SPOTS.map(([id, n]) => ({
    id,
    label: t(`ls.case.${id}` as MessageKey),
    set: (s) => goTo(s, n),
  })),
  now: nearest(SPOTS),
  note: (s) => {
    const off = [1, 2, 3].find((n) => !reaches(s, n));
    return off === undefined ? t("ls.gr.case.missing") : t("ls.gr.case.off", { n: off });
  },
};

/** A number as it is printed and worked with. */
const as = (v: number, places: number) => String(Number(v.toFixed(places)));

export function happensOf(s: SlitsState): Happens {
  const r = readingsOf(s);
  const l = lightOf(s);
  const says = (key: string) => t(`ls.formula.${key}` as MessageKey);
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`ls.row.${id}` as MessageKey),
    value,
    change,
  });
  const at = (kind: string, n = 0) => ({
    title: t(`ls.happens.${kind}` as MessageKey, { n }),
    why: t(`ls.happens.${kind}.why` as MessageKey, { n }),
  });
  // All in millimetres, so nobody has to change units on the way.
  const wave = as(s.wavelength * 1e-6, 6);
  const D = s.distance * 10;
  const y = Math.abs(placeOf(s));
  const level = row("level", `${(r.level * 100).toFixed(0)}%`);
  const n = Math.round(r.waves);

  if (s.slide === "grating") {
    const d = as(1 / s.lines, 6);
    // The spot it is nearest to, or the first one from the middle.
    const order = Math.min(Math.max(1, n), spotsOf(s));
    const sine = as((order * Number(wave)) / Number(d), 4);
    const place = (D * Number(sine)) / Math.sqrt(1 - Number(sine) ** 2);
    const inSpot = nearest(SPOTS)(s);
    const kind = !s.on
      ? "off"
      : inSpot === "middle"
        ? "middle"
        : r.alone < 0.01 && n > 0 && Math.abs(y - (stripeAt(s, n) ?? Infinity)) < 2
          ? "noSpot"
          : r.level > 0.02
            ? "spot"
            : "gap";
    return {
      ...at(kind, n),
      formulas: [
        {
          says: says("lines"),
          formula: "d = 1 ÷ N",
          worked: `d = 1 ÷ ${s.lines} = ${d} mm`,
        },
        {
          says: says("angle"),
          formula: "d × sin θ = n × λ",
          worked: `sin θ = ${order} × ${wave} ÷ ${d} = ${sine}`,
        },
        {
          says: says("spot"),
          formula: "y = D × tan θ",
          worked: `y = ${D} × ${sine} ÷ √(1 − ${sine}²) = ${place.toFixed(1)} mm`,
        },
      ],
      rows: [
        row("order", String(order)),
        row("theta", `${((Math.asin(Number(sine)) * 180) / Math.PI).toFixed(1)}°`),
        row("orders", String(spotsOf(s))),
        level,
      ],
    };
  }

  const envelope: Formula = {
    says: says("one"),
    formula: "y = λ × D ÷ a",
    worked: `y = ${wave} × ${D} ÷ ${s.width} = ${((Number(wave) * D) / s.width).toFixed(2)} mm`,
  };
  if (s.count === 1) return { ...at(s.on ? "single" : "off"), formulas: [envelope], rows: [level] };
  const path = as((s.spacing * y * 1e6) / Math.sqrt(y ** 2 + D ** 2), 1);
  const waves = Number(path) / s.wavelength;
  const half = Math.abs((r.waves % 1) - 0.5) < 0.1;
  const kind = !s.on
    ? "off"
    : n === 0 && r.waves < 0.05
      ? "middle"
      : r.alone < 0.02
        ? "faded"
        : isWhole(r.waves)
          ? "bright"
          : r.level < 0.03
            ? s.count === 2
              ? "dark"
              : "darkMany"
            : "between";
  return {
    ...at(kind, n),
    formulas: [
      {
        says: says("spacing"),
        formula: "Δy = λ × D ÷ d",
        worked: `Δy = ${wave} × ${D} ÷ ${s.spacing} = ${((Number(wave) * D) / s.spacing).toFixed(2)} mm`,
      },
      {
        says: says("path"),
        formula: "extra path = d × sin θ",
        worked: `${s.spacing} × ${y} ÷ √(${y}² + ${D}²) × 10⁶ = ${path} nm`,
      },
      {
        says: says(s.count === 2 ? "waves" : "wavesMany"),
        formula: "n = d × sin θ ÷ λ",
        worked: `n = ${path} ÷ ${s.wavelength} = ${waves.toFixed(2)}`,
      },
      envelope,
    ],
    rows: [
      row(
        "step",
        `${waves.toFixed(2)} λ`,
        t(isWhole(r.waves) ? "ls.row.in" : half ? "ls.row.out" : "ls.row.partly"),
      ),
      row("alone", `${(singleShare(l, r) * 100).toFixed(0)}%`),
      level,
    ],
  };
}
const isWhole = (waves: number) => Math.abs(waves - Math.round(waves)) < 0.06;
/** What one slit alone would give here, as a share of its own middle; nothing with the laser off. */
const singleShare = (l: ReturnType<typeof lightOf>, r: ReturnType<typeof readingsOf>) =>
  l.on ? r.alone : 0;
