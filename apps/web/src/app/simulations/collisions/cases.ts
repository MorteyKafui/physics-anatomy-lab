/** The collisions with a name, and the sums of each: momentum, bounce, push and energy. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";

import type { Cases, Formula, Happens } from "../_screen/types";
import { massesOf, pushOf, readingsOf, runOf, together, type CollisionState } from "./model";

const KINDS = ["heavy", "light", "equal", "headOn", "stick", "apart"] as const;
type Kind = (typeof KINDS)[number];

/** Bumpers that bounce, whatever was there before. */
const bouncing = (s: CollisionState) =>
  s.bumper === "rubber" ? ("rubber" as const) : ("spring" as const);
const SET: Readonly<Record<Kind, (s: CollisionState) => CollisionState>> = {
  heavy: (s) => ({ ...s, left: 600, right: 200, rightSpeed: 0, bumper: bouncing(s) }),
  light: (s) => ({ ...s, left: 200, right: 600, rightSpeed: 0, bumper: bouncing(s) }),
  equal: (s) => ({ ...s, left: 400, right: 400, rightSpeed: 0, bumper: bouncing(s) }),
  headOn: (s) => ({ ...s, rightSpeed: -s.leftSpeed, bumper: bouncing(s) }),
  stick: (s) => ({ ...s, rightSpeed: 0, bumper: "velcro" }),
  apart: (s) => ({ ...s, bumper: "thread" }),
};
export function kindOf(s: CollisionState): Kind | undefined {
  if (s.bumper === "thread") return "apart";
  if (runOf(s).meets === undefined) return undefined;
  if (s.bumper === "velcro") return "stick";
  if (s.rightSpeed < 0) return "headOn";
  if (s.rightSpeed > 0) return undefined;
  return s.left > s.right ? "heavy" : s.left < s.right ? "light" : "equal";
}

export const COLLISION_CASES: Cases<CollisionState> = {
  label: t("co.case"),
  // Equal gliders on springs are the first thing to find.
  after: "swap",
  options: KINDS.map((id) => ({
    id,
    label: t(`co.case.${id}` as MessageKey),
    set: SET[id],
  })),
  now: kindOf,
};

/** Three decimals, as they are printed and worked with; a real minus, and brackets round it. */
const third = (v: number) => Number(v.toFixed(3)) || 0;
const plain = (v: number) => String(v).replace("-", "−");
const held = (v: number) => (v < 0 ? `(${plain(v)})` : plain(v));

export function happensOf(s: CollisionState): Happens {
  const r = readingsOf(s);
  const kind = kindOf(s);
  const [m1, m2] = massesOf(s);
  // One figure more than the answers have: rounded any shorter, the momentum would seem to change.
  const speed = (v: number) => Number(v.toFixed(4)) || 0;
  const [u1, u2] = [speed(r.before[0]), speed(r.before[1])];
  const [v1, v2] = [speed(r.after[0]), speed(r.after[1])];
  const says = (key: string) => t(`co.formula.${key}` as MessageKey);
  const sum = (a: number, b: number) =>
    `p = ${m1} × ${held(a)} + ${m2} × ${held(b)} = ${plain(third(m1 * a + m2 * b))} kg m/s`;
  const before: Formula = {
    says: says("before"),
    formula: "p = m₁u₁ + m₂u₂",
    worked: sum(u1, u2),
  };
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`co.row.${id}` as MessageKey),
    value,
    change,
  });
  const push = pushOf(s);
  if (!push)
    return {
      title: t("co.happens.missed"),
      formulas: [before],
      rows: [row("both", `${plain(third(r.momentum[0]))} kg m/s`)],
      why: t("co.happens.missed.why"),
    };
  const after: Formula = {
    says: says("after"),
    formula: "p = m₁v₁ + m₂v₂",
    worked: sum(v1, v2),
  };
  const closing = third(u1 - u2);
  const parting = third(v2 - v1);
  const gained = third(m2 * v2 - m2 * u2);
  const ms = Number((push.lasts * 1000).toFixed(1));
  const steady: Formula = {
    says: says("push"),
    formula: "F × t = m₂v₂ − m₂u₂",
    worked: `F = ${plain(gained)} ÷ ${Number((ms / 1000).toFixed(4))} = ${(gained / (ms / 1000)).toFixed(1)} N`,
  };
  const energy = (a: number, b: number) => Number((m1 * a * a * 0.5 + m2 * b * b * 0.5).toFixed(4));
  const formulas: [Formula, ...Formula[]] =
    kind === "apart"
      ? [
          after,
          {
            says: says("coil"),
            formula: "E = ½m₁v₁² + ½m₂v₂²",
            worked: `E = ½ × ${m1} × ${held(v1)}² + ½ × ${m2} × ${held(v2)}² = ${energy(v1, v2)} J`,
          },
          steady,
        ]
      : [
          before,
          after,
          {
            says: says("bounce"),
            formula: "e = (v₂ − v₁) ÷ (u₁ − u₂)",
            worked: `e = ${plain(parting)} ÷ ${plain(closing)} = ${(parting / closing).toFixed(2)}`,
          },
          steady,
        ];
  const [was, is] = [together(s, r.before), together(s, r.after)];
  const going = (a: number, b: number, places = 3) => {
    const shown = (v: number) => (Number(v.toFixed(places)) || 0).toFixed(places).replace("-", "−");
    return `${shown(a)} → ${shown(b)}`;
  };
  return {
    title: t(`co.happens.${kind ?? "other"}` as MessageKey),
    formulas,
    rows: [
      row("left", `${going(was.p[0], is.p[0])} kg m/s`),
      row("right", `${going(was.p[1], is.p[1])} kg m/s`),
      row("both", `${going(was.momentum, is.momentum)} kg m/s`, t("co.row.same")),
      row(
        "energy",
        `${going(was.energy, is.energy)} J`,
        kind === "apart"
          ? t("co.row.coil")
          : t("co.row.kept", { kept: String(Math.round(r.kept * 100)) }),
      ),
    ],
    why: t(`co.happens.${kind ?? "other"}.why` as MessageKey),
  };
}
