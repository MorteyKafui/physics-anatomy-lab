"use client";

/**
 * The magnet and coil, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/magnet-and-coil/build.mjs. The magnet in its tube, the coil that turns, the needle and the
 * wires are drawn here. They hear the run's clock and show each moment of it.
 *
 * It is controlled: the screen owns the set-up, and this reports where the visitor drags the magnet.
 */
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { COIL_ART as ART } from "./art";

export type CoilSetup =
  | {
      readonly kind: "push";
      readonly turns: number;
      /** How thick the wire lies on the coil, mm. */
      readonly deep: number;
      /** The magnet's south pole goes in first. */
      readonly south: boolean;
      /** The switch is open: no current can flow. */
      readonly open: boolean;
    }
  | {
      readonly kind: "turn";
      readonly turns: number;
      /** One ring in two halves, in place of two whole ones. */
      readonly split: boolean;
    };
/** What there is to see at a moment. */
export interface CoilMoment {
  /** The magnet's middle from the coil's, mm, more than 0 to the right. */
  readonly place: number;
  /** How far the generator's coil has turned from facing the field, radians. */
  readonly angle: number;
  /** The needle, −1 to 1 of its scale. */
  readonly needle: number;
  /** The highest the meter has shown. */
  readonly top: string;
}
export interface CoilFigureProps {
  readonly setup: CoilSetup;
  /** Calls back now, and at each moment, until what it returns is called. */
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => CoilMoment;
  /** What the meter measures, and the end of its scale. */
  readonly scale: { readonly unit: string; readonly most: string };
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Where the magnet is dragged to, mm, and null when it is let go. */
  readonly onDrag: (place: number | null) => void;
}
/** The bar magnet, the coil's middle radius, and how far to each side the magnet goes, mm. */
export const MAGNET = { radius: 8, length: 50 } as const;
export const COIL = { radius: 20, wide: 16 } as const;
export const REACH = 120;
/** The generator's coil: along its shaft and across it, mm. */
export const LOOP = { long: 50, wide: 40 } as const;
/** The needle's furthest to each side, degrees. */
const SWING = 48;

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const line = (...spots: Spot[]) => `M${spots.map((s) => pair(at(s))).join("L")}`;
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;

/** A round part along u: its outline, its left-hand end, and a streak of light along it. */
const STEPS = 36;
const RING = Array.from({ length: STEPS }, (_, i) => {
  const a = (i / STEPS) * 2 * Math.PI;
  const [o, p] = [at([0, 0, 0]), at([0, Math.cos(a), Math.sin(a)])];
  return [p[0] - o[0], p[1] - o[1]] as const;
});
const ZERO = at([0, 0, ART.axis]);
const ALONG = [0, 1].map((i) => at([1, 0, ART.axis])[i]! - ZERO[i]!) as [number, number];
/** The two places on the ring where a round part's sides leave it. */
const across = RING.map(([x, y]) => x * ALONG[1] - y * ALONG[0]);
const HIGH = across.indexOf(Math.max(...across));
const LOW = across.indexOf(Math.min(...across));
const ringAt = (u: number, r: number, i: number): Flat => {
  const [x, y] = RING[((i % STEPS) + STEPS) % STEPS]!;
  return [ZERO[0] + ALONG[0] * u + x * r, ZERO[1] + ALONG[1] * u + y * r];
};
/** From one side to the other round the end, by the way that faces out of the part to the right. */
const arc = (u: number, r: number, from: number, to: number) => {
  const n = (to - from + STEPS) % STEPS;
  return Array.from({ length: n + 1 }, (_, k) => ringAt(u, r, from + k));
};
/** Whether the way round from the first side to the second is the one further along the part. */
const right = (() => {
  const mid = (list: Flat[]) => {
    const [x, y] = list[list.length >> 1]!;
    return x * ALONG[0] + y * ALONG[1];
  };
  return mid(arc(0, 1, HIGH, LOW)) > mid(arc(0, 1, LOW, HIGH));
})();
const body = (u0: number, u1: number, r: number) => {
  if (u1 <= u0) return "";
  const [a, b] = right ? [HIGH, LOW] : [LOW, HIGH];
  return closed([...arc(u1, r, a, b), ...arc(u0, r, b, a)]);
};
const end = (u: number, r: number) =>
  closed(Array.from({ length: STEPS }, (_, i) => ringAt(u, r, i)));
/** Light falls from above: a third of the way from the top edge. */
const TOPSIDE = ringAt(0, 1, HIGH)[1] < ringAt(0, 1, LOW)[1] ? HIGH : LOW;
const streak = (u0: number, u1: number, r: number) =>
  u1 <= u0 ? "" : `M${pair(ringAt(u0, r * 0.72, TOPSIDE))}L${pair(ringAt(u1, r * 0.72, TOPSIDE))}`;

/** A flange or a ring of wire: its side, then its left face with the hole through it. */
function Ring({
  u0,
  u1,
  r,
  hole,
  kind,
}: Record<"u0" | "u1" | "r" | "hole", number> & { kind: string }) {
  return (
    <g className="mc-ring" data-ring={kind}>
      <path data-side="" d={body(u0, u1, r)} />
      <path data-face="" fillRule="evenodd" d={end(u0, r) + end(u0, hole)} />
    </g>
  );
}
const HALF = COIL.wide / 2;
const FACE = -HALF - 2.5;
const HOLE = 12.5;

/** The magnet, cut at `to`, so that what is through the coil can be drawn behind it. */
function setMagnet(g: Element, place: number, south: boolean, to: number) {
  const [a, b] = [place - MAGNET.length / 2, place + MAGNET.length / 2];
  const set = (name: string, d: string) =>
    g.querySelector(`[data-m="${name}"]`)?.setAttribute("d", d);
  const cut = (u: number) => Math.min(u, to);
  set(
    "thread",
    b < to ? `M${pair(ringAt(b, 0, 0))}L${pair(ringAt(Math.min(to, ART.spool.u), 0, 0))}` : "",
  );
  set("lead", body(cut(place), cut(b), MAGNET.radius));
  set("tail", body(cut(a), cut(place), MAGNET.radius));
  set("end", a < to ? end(a, MAGNET.radius) : "");
  set("shine", streak(cut(a), cut(b), MAGNET.radius));
  const letter = (name: string, u: number, text: string) => {
    const el = g.querySelector<SVGTextElement>(`[data-m="${name}"]`);
    if (!el) return;
    const [x, y] = ringAt(u, 0, 0);
    el.setAttribute("x", String(f1(x)));
    el.setAttribute("y", String(f1(y + 5)));
    el.style.display = u + 5 < to ? "" : "none";
    if (el.textContent !== text) el.textContent = text;
  };
  letter("lead-name", place + MAGNET.length / 4, south ? "S" : "N");
  letter("tail-name", place - MAGNET.length / 4, south ? "N" : "S");
}
function Magnet({ south, part }: { south: boolean; part: "far" | "near" }) {
  const [lead, tail] = south ? ["S", "N"] : ["N", "S"];
  return (
    <g className="mc-part mc-magnet" data-kind="magnet" data-magnet={part}>
      <path data-m="thread" className="mc-thread" />
      <path data-m="lead" data-pole={lead} />
      <path data-m="tail" data-pole={tail} />
      <path data-m="end" data-pole={tail} data-end="" />
      <path data-m="shine" className="mc-streak" />
      <text data-m="lead-name" className="mc-pole" />
      <text data-m="tail-name" className="mc-pole" />
    </g>
  );
}

/** Drawn on the meter's face, in mm from the middle of its foot, y up the face less than 0. */
function faceMatrix(u: number) {
  const o = at([u, ART.meter.x1, 0]);
  const [r, d] = [at([u + 1, ART.meter.x1, 0]), at([u, ART.meter.x1, -1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - o[0])} ${n(r[1] - o[1])} ${n(d[0] - o[0])} ${n(d[1] - o[1])} ${n(o[0])} ${n(o[1])})`;
}
const PIVOT = -29;
const ARM = 34;
const dial = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${f1(r * Math.sin(a))} ${f1(PIVOT - r * Math.cos(a))}`;
};
const TICKS = Array.from({ length: 21 }, (_, i) => (i / 10 - 1) * SWING)
  .map((deg, i) => `M${dial(deg, i % 5 ? 32.5 : 31)}L${dial(deg, 35)}`)
  .join("");
function Meter({ u, scale }: { u: number; scale: CoilFigureProps["scale"] }) {
  return (
    <g className="mc-part mc-meter" data-kind="meter" transform={faceMatrix(u)}>
      <rect className="mc-dial" x="-43" y="-75" width="86" height="52" rx="1.5" />
      <path
        className="mc-ticks"
        d={`M${dial(-SWING, 35)}A35 35 0 0 1 ${dial(SWING, 35)}${TICKS}`}
      />
      <text x="-33" y="-48">
        −{scale.most}
      </text>
      <text x="33" y="-48">
        {scale.most}
      </text>
      <text x="0" y="-68" data-zero="">
        0
      </text>
      <text x="33" y="-29" data-unit="">
        {scale.unit}
      </text>
      <path className="mc-needle" data-needle="" d={`M0 ${PIVOT + 4}L0 ${PIVOT - ARM}`} />
      <circle className="mc-pin" cx="0" cy={PIVOT} r="3" />
      <rect className="mc-lcd" x="-36" y="-19" width="72" height="13" rx="1" />
      <text className="mc-top" x="0" y="-9.4" data-digits="top" />
    </g>
  );
}

/** A wire that hangs between its two ends, or rises over what is between them. */
const lead = (from: Spot, to: Spot, lift: number) => {
  const [a, b] = [at(from), at(to)];
  return `M${pair(a)}C${pair([a[0] + (b[0] - a[0]) * 0.1, a[1] - lift])} ${pair([b[0] - (b[0] - a[0]) * 0.1, b[1] - lift])} ${pair(b)}`;
};
function Lead({ d, red }: { d: string; red?: boolean }) {
  return (
    <>
      <path className="mc-lead" data-red={red ? "" : undefined} d={d} />
      <path className="mc-shine" d={d} />
    </>
  );
}
const post = (u: number, side: number): Spot => [u + side, ART.meter.x0 + 10, ART.meter.h + 6];

/** A magnet's block, of which the top, the front and the left side are seen. */
function Block({
  u,
  x,
  z,
  kind,
}: Record<"u" | "x" | "z", readonly [number, number]> & { kind: string }) {
  return (
    <g className="mc-block" data-block={kind}>
      <path
        data-side="left"
        d={`${line([u[0], x[0], z[0]], [u[0], x[1], z[0]], [u[0], x[1], z[1]], [u[0], x[0], z[1]])}Z`}
      />
      <path
        data-side="front"
        d={`${line([u[0], x[1], z[0]], [u[1], x[1], z[0]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
      <path
        data-side="top"
        d={`${line([u[0], x[0], z[1]], [u[1], x[0], z[1]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
    </g>
  );
}
const GAP = 28;
const POLE = { deep: 26, z: [10, 104], x: [-30, 30] } as const;
const Z = ART.shaft;
/** A round part along x, seen from its front end. */
const disc = (x0: number, x1: number, r: number) => {
  const ring = (x: number) =>
    Array.from({ length: 28 }, (_, i): Flat => {
      const a = (i / 28) * 2 * Math.PI;
      return at([r * Math.cos(a), x, Z + r * Math.sin(a)]);
    });
  const [back, front] = [ring(x0), ring(x1)];
  return {
    side:
      closed(back) +
      back
        .map((p, i) => closed([p, front[i]!, front[(i + 1) % 28]!, back[(i + 1) % 28]!]))
        .join(""),
    face: closed(front),
  };
};
function Round({ x0, x1, r, kind }: { x0: number; x1: number; r: number; kind: string }) {
  const d = disc(x0, x1, r);
  return (
    <g className="mc-round" data-round={kind}>
      <path data-side="" d={d.side} />
      <path data-face="" d={d.face} />
    </g>
  );
}
/** The generator's coil, handle and split ring as they stand once turned. */
function setTurn(el: Element, angle: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  /** A place on what turns: so far from the shaft up the coil's plane, and so far along the shaft. */
  const on = (up: number, x: number): Spot => [s * up, x, Z + c * up];
  const [r, h] = [LOOP.wide / 2, LOOP.long / 2];
  const set = (name: string, d: string) =>
    el.querySelector(`[data-t="${name}"]`)?.setAttribute("d", d);
  const loop = `${line(on(r, h), on(r, -h), on(-r, -h), on(-r, h))}Z`;
  set("loop", loop);
  set("loop-shine", loop);
  set("mark", line(on(r, h * 0.7), on(r, -h * 0.7)));
  set("crank", line([0, 82, Z], on(20, 82)));
  set("grip", line(on(20, 82), on(20, 98)));
  set(
    "slit",
    [1, -1]
      .map((k) => line([c * k * 3, 68, Z - s * k * 3], [c * k * 9, 68, Z - s * k * 9]))
      .join(""),
  );
}

const SPOTS: Readonly<Record<"push" | "turn", Readonly<Record<string, Spot>>>> = {
  push: {
    coil: [0, 0, ART.axis + ART.flange],
    // At the coil: it goes with the magnet from there.
    magnet: [0, 0, ART.axis + 8],
    tube: [96, 0, ART.axis + 10],
    winder: [ART.spool.u, 0, ART.axis],
    switch: [ART.switchAt[0], ART.switchAt[1], 22],
    meter: [40, ART.meter.x0, ART.meter.h + 8],
  },
  turn: {
    field: [-GAP - POLE.deep, 0, POLE.z[1]],
    loop: [0, -LOOP.long / 2, Z + 26],
    rings: [10, 62, Z + 12],
    shaft: [0, 98, Z - 34],
    meter: [ART.meter.turn, ART.meter.x0, ART.meter.h + 8],
  },
};
const never = () => () => {};
const DRAWN = { push: { __html: ART.push }, turn: { __html: ART.turn } };

export function CoilFigure(props: CoilFigureProps) {
  const { setup: s, hear, moment, labels, pick, letters, onDrag } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; place: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const south = s.kind === "push" && s.south;
  useEffect(
    () =>
      hear(() => {
        const el = host.current;
        if (!el) return;
        const now = moment();
        for (const g of el.querySelectorAll("[data-magnet]"))
          setMagnet(
            g,
            now.place,
            south,
            g.getAttribute("data-magnet") === "near" ? FACE : Infinity,
          );
        el.querySelector('[data-tag="magnet"]')?.setAttribute(
          "transform",
          `translate(${f1(ALONG[0] * now.place)} ${f1(ALONG[1] * now.place)})`,
        );
        const turning = el.querySelector("[data-turning]");
        if (turning) setTurn(turning, now.angle);
        const needle = Math.max(-1.06, Math.min(1.06, now.needle)) * SWING;
        el.querySelector("[data-needle]")?.setAttribute(
          "transform",
          `rotate(${f1(needle)} 0 ${PIVOT})`,
        );
        const top = el.querySelector('[data-digits="top"]');
        if (top && top.textContent !== now.top) top.textContent = now.top;
      }),
    [hear, moment, south, drawn, s.kind, labels],
  );

  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ];
  };
  /** How far along the tube the pointer is, or null when it is not on it. */
  const along = (e: PointerEvent, near: boolean) => {
    const [x, y] = place(e);
    const u = (x - ZERO[0]) / ALONG[0];
    return !near || (Math.abs(y - ZERO[1] - ALONG[1] * u) < 26 && Math.abs(u) < 150) ? u : null;
  };
  const drop = () => {
    if (!held.current) return;
    held.current = null;
    onDrag(null);
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = SPOTS[s.kind][group];
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 16) }];
      });
  const outer = COIL.radius + (s.kind === "push" ? s.deep / 2 : 0);
  const [su, sx, sz] = ART.switchAt;
  const mu = s.kind === "push" ? ART.meter.push : ART.meter.turn;
  return (
    <div
      ref={host}
      className="iso-stage mc-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        const u = s.kind === "push" && e.button === 0 ? along(e, true) : null;
        if (u === null) return;
        // Pressed away from the magnet, it is taken hold of where it is, not thrown to the hand.
        held.current = { x: u, place: moment().place };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
        onDrag(held.current.place);
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor =
            s.kind === "push" && along(e, true) !== null ? "ew-resize" : "";
          return;
        }
        const u = held.current.place + along(e, false)! - held.current.x;
        onDrag(Math.max(-REACH, Math.min(REACH, u)));
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg mc-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN[s.kind]} />
          {s.kind === "push" ? (
            <>
              <Magnet south={south} part="far" />
              <g className="mc-part" data-kind="tube">
                <path className="mc-tube" d={body(0, ART.tube.half, ART.tube.r)} />
                <path className="mc-streak" d={streak(0, ART.tube.half, ART.tube.r)} />
              </g>
              <g className="mc-part" data-kind="coil">
                <Ring u0={HALF} u1={HALF + 2.5} r={ART.flange} hole={HOLE} kind="flange" />
                <path className="mc-wire" d={body(-HALF, HALF, outer)} />
                {[-6, -4, -2, 0, 2, 4, 6].map((u) => (
                  <path key={u} className="mc-winding" d={winding(u, outer)} />
                ))}
                <path className="mc-streak" d={streak(-HALF, HALF, outer)} />
                <Ring u0={FACE} u1={-HALF} r={ART.flange} hole={HOLE} kind="flange" />
              </g>
              <Magnet south={south} part="near" />
              <g className="mc-part" data-kind="tube">
                <path className="mc-tube" d={body(-ART.tube.half, FACE, ART.tube.r)} />
                <path className="mc-tube" data-end="" d={end(-ART.tube.half, ART.tube.r)} />
                <path className="mc-streak" d={streak(-ART.tube.half, FACE, ART.tube.r)} />
              </g>
              <g className="mc-part" data-kind="switch">
                <path
                  className="mc-blade"
                  d={line(
                    [su + 22, sx, sz + 2],
                    s.open ? [su - 8, sx, sz + 34] : [su - 24, sx, sz + 2],
                  )}
                />
              </g>
              <Lead d={lead([-9, 12, 72], [su + 22, sx, sz], 6)} />
              <Lead d={lead([su - 22, sx, sz], post(mu, -32), 46)} />
              <Lead d={lead([9, 12, 72], post(mu, 32), 26)} red />
            </>
          ) : (
            <g data-turning="">
              <g className="mc-part" data-kind="field">
                <Block u={[GAP, GAP + POLE.deep]} x={POLE.x} z={POLE.z} kind="south" />
              </g>
              <g className="mc-part" data-kind="shaft">
                <path className="mc-shaft" d={line([0, -50, Z], [0, 82, Z])} />
              </g>
              <g className="mc-part" data-kind="loop">
                <path data-t="loop" className="mc-loop" style={{ strokeWidth: 4 + s.turns / 60 }} />
                <path data-t="loop-shine" className="mc-shine" />
                <path data-t="mark" className="mc-mark" />
              </g>
              <g className="mc-part" data-kind="field" data-near="">
                <Block u={[-GAP - POLE.deep, -GAP]} x={POLE.x} z={POLE.z} kind="north" />
                {([-1, 1] as const).map((side) => {
                  const [x, y] = at([side * (GAP + POLE.deep / 2), POLE.x[1], 60]);
                  return (
                    <text key={side} className="mc-pole" data-big="" x={f1(x)} y={f1(y + 6)}>
                      {side < 0 ? "N" : "S"}
                    </text>
                  );
                })}
              </g>
              <g className="mc-part" data-kind="rings">
                {s.split ? (
                  <>
                    <Round x0={52} x1={68} r={9} kind="ring" />
                    <path data-t="slit" className="mc-slit" />
                  </>
                ) : (
                  <>
                    <Round x0={50} x1={56} r={9} kind="ring" />
                    <Round x0={62} x1={68} r={9} kind="ring" />
                  </>
                )}
                <Lead d={lead([9, s.split ? 60 : 53, Z], post(mu, -32), 40)} />
                <Lead
                  d={lead(s.split ? [-9, 60, Z] : [9, 65, Z], post(mu, 32), s.split ? 74 : 60)}
                  red
                />
              </g>
              <g className="mc-part" data-kind="shaft">
                <Round x0={78} x1={84} r={5} kind="hub" />
                <path data-t="crank" className="mc-crank" />
                <path data-t="grip" className="mc-grip" />
              </g>
            </g>
          )}
          <Meter u={mu} scale={props.scale} />
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="mc-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="mc-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
/** One turn of the wire as it shows on the outside of the coil. */
function winding(u: number, r: number) {
  const [a, b] = right ? [HIGH, LOW] : [LOW, HIGH];
  return `M${arc(u, r, a, b).map(pair).join("L")}`;
}
