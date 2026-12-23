import { shadowsOf } from "./shadows";
import type { Lead, Terminal } from "@pa/experiments";
import { memo } from "react";

import { OHMS_LAW_ART, type OhmsLawArtItem, type OhmsLawDial } from "./ohms-law-art";

/**
 * The Ohm's law bench drawn with the Anatomy kit (figures/ohms-law/build.mjs): two dry cells in a
 * holder, the plug key, the standard resistor R, a moving-coil ammeter and voltmeter, and the
 * potentiometer wire PQ over its metre rule, with the jockey. The student's leads are drawn
 * between the terminals they joined, sagging onto the bench.
 *
 * The figure draws a given state and does no physics: the caller passes the needles' positions
 * from the meters' readings (packages/experiments), so what moves is the model. Each part is in
 * its real material (packages/ui materials.css); the line drawing ignores them.
 */

/** The apparatus, as the part cards and the shelf name it. */
export const OHMS_LAW_PARTS = [
  "cells",
  "key",
  "resistor",
  "ammeter",
  "voltmeter",
  "wire",
  "jockey",
  "leads",
] as const;
export type OhmsLawPart = (typeof OHMS_LAW_PARTS)[number];

type Pt = { x: number; y: number };
const pt = ([x, y]: readonly [number, number] | readonly number[]): Pt => ({ x: x!, y: y! });
const ART = OHMS_LAW_ART;

/** The whole drawing, in its own units. */
export const OHMS_LAW_VIEWBOX = { x: 0, y: 0, width: ART.width, height: ART.height };

/** The bench without the empty worktop above the apparatus: the view the lab and cards show. */
export const OHMS_LAW_LAB_VIEWBOX = { x: 0, y: 0, width: ART.width, height: ART.height };

/**
 * A close-up of a meter's dial, as a student leans in to read it: the dial plate and its scale,
 * in the drawing's units (a viewBox string).
 */
export function dialViewBox(meter: "ammeter" | "voltmeter", pad = 4): string {
  const d = ART.dials[meter];
  // The dial plate runs 30 units either side of the pivot and from just below it to near the
  // top of the sloped face (figures/ohms-law/build.mjs).
  const corners = [
    [-32, -7],
    [32, -7],
    [32, 30],
    [-32, 30],
  ].map(([a, b]) => ({
    x: d.pivot[0] + a! * d.across[0] + b! * d.up[0],
    y: d.pivot[1] + a! * d.across[1] + b! * d.up[1],
  }));
  const x0 = Math.min(...corners.map((c) => c.x)) - pad;
  const y0 = Math.min(...corners.map((c) => c.y)) - pad;
  const x1 = Math.max(...corners.map((c) => c.x)) + pad;
  const y1 = Math.max(...corners.map((c) => c.y)) + pad;
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`;
}

/** Which part each drawn item belongs to, as the cards and the shelf know it. */
const PART_OF: Record<OhmsLawArtItem["part"], OhmsLawPart | "bench"> = {
  bench: "bench",
  wire: "wire",
  jockey: "jockey",
  cells: "cells",
  key: "key",
  plug: "key",
  resistor: "resistor",
  ammeter: "ammeter",
  voltmeter: "voltmeter",
};

/** Where the jockey's knife edge touches, for PJ metres along a wire `length` long. */
function jockeyShift(at: number, pressed: boolean, length: number): Pt {
  const s = at / length - ART.jockey.rest;
  const [px, py] = ART.jockey.perMetre;
  const [lx, ly] = ART.jockey.lift;
  return { x: px * s + (pressed ? 0 : lx), y: py * s + (pressed ? 0 : ly) };
}

/** Each terminal's point in the drawing: where a lead clips on. */
export function terminalAt(
  t: Terminal,
  jockey: { at: number; pressed: boolean } = { at: 0.5, pressed: true },
  length = 1,
): Pt {
  if (t === "jockey") {
    const o = jockeyShift(jockey.at, jockey.pressed, length);
    const top = pt(ART.jockey.top);
    return { x: top.x + o.x, y: top.y + o.y };
  }
  return pt(ART.terminals[t]!);
}

/** The point on the wire PJ metres from P, in the drawing (where the knife edge would touch). */
export function wirePoint(at: number, length = 1): Pt {
  const o = jockeyShift(at, true, length);
  const tip = pt(ART.jockey.tip);
  return { x: tip.x + o.x, y: tip.y + o.y };
}

/** The wire's ends on screen: a pointer's place along it gives PJ. */
export function pjAt(p: Pt, length = 1): number {
  const a = wirePoint(0, length);
  const b = wirePoint(length, length);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const s = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  return Math.min(length, Math.max(0, s * length));
}

/** A lead from one terminal to another, hanging onto the bench between them. */
export function leadPath(a: Pt, b: Pt): string {
  const [dx, dy] = ART.down;
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  // The slack reaches the worktop: a fall of about a quarter of the span, never less than 14.
  const fall = 14 + 0.22 * span;
  const n = Math.hypot(dx, dy);
  const ox = (dx / n) * fall;
  const oy = (dy / n) * fall;
  const f = (v: number) => v.toFixed(1);
  return `M${f(a.x)},${f(a.y)}C${f(a.x + ox * 0.9)},${f(a.y + oy * 0.9)} ${f(b.x + ox * 0.9)},${f(b.y + oy * 0.9)} ${f(b.x)},${f(b.y)}`;
}

const PLUS: readonly Terminal[] = ["cell+", "A+", "V+"];
const same = (l: Lead, m: Lead) =>
  (l[0] === m[0] && l[1] === m[1]) || (l[0] === m[1] && l[1] === m[0]);

/** The needle's tip for a fraction of full scale: past either end it rests on its stop. */
function needleTip(d: OhmsLawDial, frac: number): Pt {
  const f = Math.min(1.04, Math.max(-0.04, frac));
  const a = d.from + (d.to - d.from) * f;
  const c = Math.cos(a) * d.radius;
  const s = Math.sin(a) * d.radius;
  return {
    x: d.pivot[0] + c * d.across[0] + s * d.up[0],
    y: d.pivot[1] + c * d.across[1] + s * d.up[1],
  };
}

/** Each assembly's share of the way out at a pose: staggered, each a little after the one before. */
function apartShare(piece: string, apart: number): number {
  const { order, stagger } = ART.apart;
  const i = (order as readonly string[]).indexOf(piece);
  if (i < 0) return 0;
  const t = apart * (1 + (order.length - 1) * stagger) - i * stagger;
  return Math.min(1, Math.max(0, t));
}
function explodeOffset(part: string, apart: number) {
  const piece = ART.apart.pieces[part];
  const out = piece ? ART.apart.out[piece] : undefined;
  if (!piece || !out || apart <= 0) return { x: 0, y: 0, lift: 0 };
  const s = apartShare(piece, apart);
  return { x: out.by[0] * s, y: out.by[1] * s, lift: out.lift * s };
}
const translate = (o: Pt) =>
  o.x || o.y ? `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)})` : undefined;

export interface OhmsLawFigureProps {
  /** The leads the student has joined. */
  leads?: readonly Lead[];
  keyClosed?: boolean;
  /** Where the jockey is, PJ in m, and whether it is pressed on the wire. */
  jockey?: { at: number; pressed: boolean };
  /** The wire's length, m. */
  wireLength?: number;
  /** Each needle, as a fraction of full scale; past 0 or 1 it rests on its stop. */
  ammeter?: number;
  voltmeter?: number;
  /** A lead being drawn from a terminal to a point in drawing units. */
  pending?: { from: Terminal; to: Pt };
  /** Terminals to light: where a lead could go next. */
  lit?: readonly Terminal[];
  /** Terminals marked wrong, ringed at once. */
  wrong?: readonly Terminal[];
  /** Leads to light, such as one the coach is pointing at. */
  litLeads?: readonly Lead[];
  /** Leads marked wrong. */
  wrongLeads?: readonly Lead[];
  /** Leads the coach is showing, not yet joined: drawn dashed in the accent. */
  ghostLeads?: readonly Lead[];
  /** The parts on the bench; by default all of them. */
  parts?: readonly OhmsLawPart[];
  /** A part to light, as the part cards and the coach do. */
  highlight?: OhmsLawPart;
  /** Letters keying the parts (the Labels switch, labelled exports). */
  letters?: Partial<Record<OhmsLawPart, string>>;
  /** Taken apart: 0 assembled, 1 fully apart (the cells, the plug and the jockey lift out). */
  apart?: number;
  viewBox?: string;
  /** Accessible description; omit for a decorative copy. */
  label?: string;
  className?: string;
  /** Where to place the figure inside another drawing (a nested svg), in that drawing's units. */
  place?: { x: number; y: number; width: number; height: number };
}

type Shown = ReadonlySet<string>;

/** The still parts, drawn once for each set of parts on the bench: a needle's flicker repaints only itself. */
const Still = memo(function Still({
  items,
  shown,
  highlight,
}: {
  items: readonly OhmsLawArtItem[];
  shown: string;
  highlight: string | undefined;
}) {
  const on = new Set(shown.split(" ")) as Shown;
  return (
    <>
      {items.map((item, i) =>
        on.has(PART_OF[item.part]) ? (
          <g
            key={i}
            data-part={PART_OF[item.part]}
            data-material={ART.materials[item.part]}
            data-lit={highlight === PART_OF[item.part] ? "" : undefined}
            dangerouslySetInnerHTML={{
              __html:
                item.part === "bench"
                  ? shadowsOf(item.svg, (p) => on.has(p as OhmsLawPart))
                  : item.svg,
            }}
          />
        ) : null,
      )}
    </>
  );
});

const ITEMS = ART.items;
/** The items before the dials and after them: a needle is drawn right over its dial. */
const STILL = ITEMS.filter((i) => !i.slot);

export function OhmsLawFigure({
  leads = [],
  keyClosed = true,
  jockey = { at: 0.5, pressed: false },
  wireLength = 1,
  ammeter = 0,
  voltmeter = 0,
  pending,
  lit = [],
  wrong = [],
  litLeads = [],
  wrongLeads = [],
  ghostLeads = [],
  parts = OHMS_LAW_PARTS,
  highlight,
  letters,
  apart = 0,
  viewBox = `${OHMS_LAW_LAB_VIEWBOX.x} ${OHMS_LAW_LAB_VIEWBOX.y} ${OHMS_LAW_LAB_VIEWBOX.width} ${OHMS_LAW_LAB_VIEWBOX.height}`,
  label,
  className,
  place,
}: OhmsLawFigureProps) {
  const has = (p: OhmsLawPart) => parts.includes(p);
  const shown = ["bench", ...parts].join(" ");
  const exploded = apart > 0;
  const plugOut = keyClosed ? { x: 0, y: 0 } : pt(ART.plug.out);
  const jShift = jockeyShift(jockey.at, jockey.pressed, wireLength);
  const at = (t: Terminal) => terminalAt(t, jockey, wireLength);

  const slotNode = (item: OhmsLawArtItem, i: number, extra: Pt = { x: 0, y: 0 }) => {
    const o = item.slot === "plug" ? plugOut : item.slot === "jockey" ? jShift : { x: 0, y: 0 };
    const part = PART_OF[item.part];
    if (!has(part as OhmsLawPart)) return null;
    return (
      <g
        key={i}
        data-part={part}
        data-slot={item.slot}
        data-lit={highlight === part ? "" : undefined}
        transform={translate({ x: o.x + extra.x, y: o.y + extra.y })}
        dangerouslySetInnerHTML={{ __html: item.svg }}
      />
    );
  };
  const needle = (m: "ammeter" | "voltmeter", frac: number) => {
    if (!has(m) || exploded) return null;
    const d = ART.dials[m];
    const tip = needleTip(d, frac);
    return (
      <g key={`needle-${m}`} data-needle={m} data-material="enamel">
        <path
          className="pa-needle"
          d={`M${d.pivot[0]},${d.pivot[1]}L${tip.x.toFixed(2)},${tip.y.toFixed(2)}`}
        />
        <circle cx={d.pivot[0]} cy={d.pivot[1]} r={1.3} className="pa-needle-hub" />
      </g>
    );
  };

  const drawLead = (l: Lead, extra?: { cls?: string; key?: string }) => {
    const plus = PLUS.includes(l[0]) || PLUS.includes(l[1]);
    const a = at(l[0]);
    const b = at(l[1]);
    const marked = wrongLeads.some((m) => same(l, m))
      ? "wrong"
      : highlight === "leads" || litLeads.some((m) => same(l, m))
        ? "lit"
        : undefined;
    return (
      <g
        key={extra?.key ?? `${l[0]}~${l[1]}`}
        data-lead={`${l[0]}~${l[1]}`}
        data-material={plus ? "lead-red" : "lead-black"}
        data-mark={marked}
      >
        <path className="pa-lead-shade" d={leadPath(a, b)} />
        <path className={`pa-lead${plus ? " pa-lead-plus" : ""}`} d={leadPath(a, b)} />
        <circle cx={a.x} cy={a.y} r={1.8} className="pa-lead-end" />
        <circle cx={b.x} cy={b.y} r={1.8} className="pa-lead-end" />
      </g>
    );
  };

  const ring = (t: Terminal, cls: string, r: number) => {
    const p = at(t);
    return (
      <circle key={`${cls}-${t}`} data-terminal-ring={t} cx={p.x} cy={p.y} r={r} className={cls} />
    );
  };

  return (
    <svg
      viewBox={viewBox}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
      {...(place
        ? { ...place, style: { width: place.width, height: place.height, overflow: "hidden" } }
        : {})}
    >
      {exploded ? (
        ITEMS.map((item, i) => ({
          item,
          i,
          o: explodeOffset(item.slot ? item.slot : item.part, apart),
        }))
          .filter(({ item }) => ["bench", ...parts].includes(PART_OF[item.part]))
          .sort((x, y) => x.item.key + x.o.lift - (y.item.key + y.o.lift))
          .map(({ item, i, o }) =>
            item.slot ? (
              slotNode(item, i, o)
            ) : (
              <g
                key={i}
                data-part={PART_OF[item.part]}
                data-material={ART.materials[item.part]}
                transform={translate(o)}
                dangerouslySetInnerHTML={{
                  __html:
                    item.part === "bench"
                      ? shadowsOf(item.svg, (p) => has(p as OhmsLawPart), true)
                      : item.svg,
                }}
              />
            ),
          )
      ) : (
        <>
          <Still items={STILL} shown={shown} highlight={highlight} />
          {/* The plug sits in its key, behind nothing; the jockey stands at the front. */}
          {ITEMS.map((item, i) => (item.slot === "plug" ? slotNode(item, i) : null))}
          {needle("voltmeter", voltmeter)}
          {needle("ammeter", ammeter)}
          {ITEMS.map((item, i) => (item.slot === "jockey" ? slotNode(item, i) : null))}
          {jockey.pressed && has("jockey") && (
            <circle
              data-contact
              cx={wirePoint(jockey.at, wireLength).x}
              cy={wirePoint(jockey.at, wireLength).y}
              r={1.8}
              className="pa-contact"
            />
          )}
        </>
      )}
      {!exploded && (
        <g className="pa-leads" data-part="leads" data-lit={highlight === "leads" ? "" : undefined}>
          {leads.map((l) => drawLead(l))}
          {ghostLeads.map((l) => (
            <path
              key={`ghost-${l[0]}~${l[1]}`}
              data-ghost-lead={`${l[0]}~${l[1]}`}
              className="pa-lead-pending"
              d={leadPath(at(l[0]), at(l[1]))}
            />
          ))}
          {pending && (
            <path className="pa-lead-pending" d={leadPath(at(pending.from), pending.to)} />
          )}
        </g>
      )}
      {!exploded && lit.map((t) => ring(t, "pa-slot", 7))}
      {!exploded && wrong.map((t) => ring(t, "pa-wrong", 7))}
      {letters && (
        <g className="pa-letters">
          {(Object.entries(letters) as [OhmsLawPart, string][])
            .filter(([p]) => has(p) && p !== "leads")
            .map(([p, letter]) => {
              const base = pt(ART.letters[p]!);
              const o = p === "jockey" ? jShift : explodeOffset(p, apart);
              const x = base.x + o.x;
              const y = base.y + o.y;
              return (
                <g key={p} data-letter={p}>
                  <rect x={x - 8} y={y - 8} width={16} height={16} className="pa-tag" />
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={11} className="pa-tag-text">
                    {letter}
                  </text>
                </g>
              );
            })}
        </g>
      )}
    </svg>
  );
}

/** A part's box in the drawing, with room round it. */
export function ohmsLawPartBox(part: OhmsLawPart, pad = 12) {
  if (part === "leads") return { x: 0, y: 0, width: 120, height: 80 };
  const b = ART.boxes[part === "key" ? "key" : part]!;
  const plug = part === "key" ? ART.boxes.plug : undefined;
  const x0 = Math.min(b[0], plug?.[0] ?? Infinity);
  const y0 = Math.min(b[1], plug?.[1] ?? Infinity);
  const x1 = Math.max(b[2], plug?.[2] ?? -Infinity);
  const y1 = Math.max(b[3], plug?.[3] ?? -Infinity);
  return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad };
}

/**
 * One part on its own, as a part card or the shelf shows it: as it is, or taken apart, its pieces
 * drawn a step further out along the screen's diagonal so the reader sees what it is made of.
 */
export function OhmsLawPartView({
  part,
  apart = false,
  label,
  className,
}: {
  part: OhmsLawPart;
  apart?: boolean;
  label?: string;
  className?: string;
}) {
  const svgProps = {
    role: label ? "img" : undefined,
    "aria-label": label,
    "aria-hidden": label ? undefined : true,
    className: `iso iso-svg pa-figure${className ? ` ${className}` : ""}`,
  } as const;
  if (part === "leads") {
    // A pair of leads as they lie in the tray: red and black, spade ends.
    const a = { x: 14, y: 22 };
    const b = { x: 106, y: 30 };
    const c = { x: 16, y: 46 };
    const d = { x: 104, y: 56 };
    const gap = apart ? 10 : 0;
    return (
      <svg viewBox="0 0 120 80" {...svgProps}>
        <g data-material="lead-red" transform={`translate(0 ${-gap})`}>
          <path className="pa-lead-shade" d={leadPath(a, b)} />
          <path className="pa-lead pa-lead-plus" d={leadPath(a, b)} />
          <circle cx={a.x} cy={a.y} r={2.4} className="pa-lead-end" />
          <circle cx={b.x} cy={b.y} r={2.4} className="pa-lead-end" />
        </g>
        <g data-material="lead-black" transform={`translate(0 ${gap})`}>
          <path className="pa-lead-shade" d={leadPath(c, d)} />
          <path className="pa-lead" d={leadPath(c, d)} />
          <circle cx={c.x} cy={c.y} r={2.4} className="pa-lead-end" />
          <circle cx={d.x} cy={d.y} r={2.4} className="pa-lead-end" />
        </g>
      </svg>
    );
  }
  const items = ITEMS.filter((i) => PART_OF[i.part] === part);
  const b = ohmsLawPartBox(part);
  // Taken apart, each piece moves the way the part really comes apart (figures/ohms-law/build.mjs):
  // the view grows to hold them all.
  const moveOf = (i: OhmsLawArtItem) => (apart && i.card ? i.card : ([0, 0] as const));
  const moves = items.map(moveOf);
  const grow = {
    left: Math.max(0, ...moves.map(([x]) => -x)),
    right: Math.max(0, ...moves.map(([x]) => x)),
    up: Math.max(0, ...moves.map(([, y]) => -y)),
    down: Math.max(0, ...moves.map(([, y]) => y)),
  };
  const box = {
    x: b.x - grow.left,
    y: b.y - grow.up,
    width: b.width + grow.left + grow.right,
    height: b.height + grow.up + grow.down,
  };
  return (
    <svg viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} {...svgProps}>
      <g data-material={ART.materials[items[0]?.part ?? "bench"]}>
        {items.map((item, i) => (
          <g
            key={i}
            transform={
              apart && item.card ? `translate(${item.card[0]} ${item.card[1]})` : undefined
            }
            dangerouslySetInnerHTML={{ __html: item.svg }}
          />
        ))}
      </g>
      {(part === "ammeter" || part === "voltmeter") && (
        <g data-material="enamel">
          <path
            className="pa-needle"
            d={`M${ART.dials[part].pivot[0]},${ART.dials[part].pivot[1]}L${needleTip(ART.dials[part], 0).x},${needleTip(ART.dials[part], 0).y}`}
          />
        </g>
      )}
    </svg>
  );
}
