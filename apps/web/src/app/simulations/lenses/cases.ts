/** Where the slide can stand, by name, and what the lens does with it there: ADR 0061's shared blocks. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";

import { snap } from "../_screen/logic";
import type { Cases, Happens } from "../_screen/types";
import { FOCAL, LETTER_HEIGHT, OBJECT, readingsOf, SCREEN, type LensState } from "./model";

export const PLACES = ["beyond", "twice", "between", "focus", "inside"] as const;
export type Place = (typeof PLACES)[number];

export function placeOf({ object: u, focalLength }: LensState): Place {
  const f = Math.abs(focalLength);
  if (u > 2 * f) return "beyond";
  if (u === 2 * f) return "twice";
  if (u > f) return "between";
  return u === f ? "focus" : "inside";
}

/** The slide moves there and the screen stays, so making the picture sharp is still the visitor's. */
export function putAt(s: LensState, place: Place): LensState {
  if (placeOf(s) === place) return s;
  // This bench ends at twice the weakest lens's focal length, so going further takes the next lens.
  const own = Math.abs(s.focalLength);
  const f =
    place === "beyond" && 2 * own >= OBJECT.max ? FOCAL.findLast((x) => 2 * x < OBJECT.max)! : own;
  // Between the two, no nearer the focus than keeps the picture on the bench.
  const nearest = 1 / (1 / f - 1 / SCREEN.max);
  const object = {
    beyond: 2.3 * f,
    twice: 2 * f,
    between: Math.max(1.5 * f, nearest + 0.5),
    focus: f,
    inside: 0.6 * f,
  }[place];
  return { ...s, focalLength: Math.sign(s.focalLength) * f, object: snap(object, OBJECT) };
}

const word = (place: Place, part: string) => t(`le.case.${place}${part}` as MessageKey);

export const LENS_CASES: Cases<LensState> = {
  label: t("le.case"),
  options: PLACES.map((id) => ({ id, label: word(id, ""), set: (s) => putAt(s, id) })),
  now: placeOf,
};

/** "25" or "25.3": as short as it is exact. */
const short = (v: number) => String(Number(v.toFixed(1)));
const minus = (v: string) => v.replace("-", "−");

export function happensOf(s: LensState): Happens {
  const place = placeOf(s);
  const { object: u, focalLength: f } = s;
  const { image, power } = readingsOf(s);
  const thin = f < 0;
  const sum = `1/v = ${thin ? "−" : ""}1/${Math.abs(f)} − 1/${short(u)} = ${minus((1 / f - 1 / u).toFixed(4))}`;
  const times = image === undefined ? undefined : Math.abs(image) / u;
  const none = t("le.happens.none");
  return {
    title: word(place, ".title"),
    formulas: [
      {
        says: t(thin ? "le.happens.v.thin" : "le.happens.v.says"),
        formula: "1/v = 1/f − 1/u",
        worked:
          image === undefined
            ? t("le.happens.v.none", { sum })
            : t("le.happens.v", { sum, v: minus(image.toFixed(1)) }),
      },
      ...(image === undefined || times === undefined
        ? []
        : [
            {
              says: t(image < 0 ? "le.happens.m.back" : "le.happens.m.says"),
              formula: "m = v ÷ u",
              worked: `m = ${Math.abs(image).toFixed(1)} ÷ ${short(u)} = ${times.toFixed(2)}`,
            },
          ]),
      {
        says: t(thin ? "le.happens.p.thin" : "le.happens.p.says"),
        formula: "P = 1 ÷ f",
        worked: t("le.happens.p", {
          sum: `P = 1 ÷ ${thin ? "(" : ""}${minus((f / 100).toFixed(2))}${thin ? ")" : ""}`,
          p: minus(power.toFixed(1)),
        }),
      },
    ],
    rows: [
      {
        id: "where",
        name: t("le.happens.where"),
        value:
          image === undefined
            ? none
            : t(image > 0 ? "le.happens.behind" : "le.happens.front", {
                cm: Math.abs(image).toFixed(1),
              }),
      },
      {
        id: "kind",
        name: t("le.happens.kind"),
        value: thin ? t("le.case.inside.kind") : word(place, ".kind"),
      },
      {
        id: "up",
        name: t("le.happens.up"),
        value: image === undefined ? none : t(image > 0 ? "le.happens.over" : "le.happens.upright"),
      },
      {
        id: "size",
        name: t("le.happens.size"),
        value:
          times === undefined
            ? none
            : t("le.happens.tall", {
                from: LETTER_HEIGHT.toFixed(1),
                to: (times * LETTER_HEIGHT).toFixed(1),
              }),
        change:
          times === undefined
            ? undefined
            : t(
                place === "twice" && !thin
                  ? "le.happens.same"
                  : times > 1
                    ? "le.happens.larger"
                    : "le.happens.smaller",
              ),
      },
    ],
    why: thin ? t("le.thin.why") : word(place, ".why"),
  };
}
