"use client";

/**
 * Ice to steam, live (Simulations, ADR 0049): the Anatomy figure from figures/ice-to-steam/build.mjs.
 * The beaker and what is in it, the probe, the lagging, the bubbles and the steam are drawn here. They
 * hear the run's clock and show each moment of it.
 *
 * It is controlled: the screen owns the set-up, and this reports how the visitor turns the dial.
 */
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { ICE_ART as ART } from "./art";

export interface IceMoment {
  /** g. */
  readonly ice: number;
  readonly water: number;
  /** 0 to 1: how hard it is boiling. */
  readonly boil: number;
  /** Goes on while the run does, for what only shows that something moves. */
  readonly phase: number;
  readonly temperature: string;
  readonly energy: string;
}
export interface IceFigureProps {
  /** g of ice at first. */
  readonly mass: number;
  readonly power: string;
  /** How far round the heater's dial is, 0 to 1. */
  readonly dial: number;
  /** Wrapped in lagging, with a lid on. */
  readonly lagged: boolean;
  /** Calls back now, and at each moment of a run, until what it returns is called. */
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => IceMoment;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The dial turned to a share of its way round. */
  readonly onDial: (dial: number) => void;
}

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const line = (...spots: Spot[]) => `M${spots.map((s) => pair(at(s))).join("L")}`;
/** The beaker's inside and height, mm. */
const R = 45;
const HIGH = 140;
const FLOOR = ART.plate + 3;
const TOP = FLOOR + HIGH;
/** An ice cube's side, mm, and its mass, g. */
const CUBE = 29;
const CUBE_MASS = (CUBE / 10) ** 3 * 0.917;

const circle = (r: number, z: number): Flat[] =>
  Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return at([r * Math.cos(a), r * Math.sin(a), z]);
  });
const ring = (r: number, z: number) => `M${circle(r, z).map(pair).join("L")}Z`;
/** Where a round body's sides are, and the ways round its front and its back between them. */
const EDGE = (() => {
  const c = circle(1, 0);
  const left = c.reduce((best, p, i) => (p[0] < c[best]![0] ? i : best), 0);
  const right = c.reduce((best, p, i) => (p[0] > c[best]![0] ? i : best), 0);
  const way = c[(left + 6) % 48]![1] > c[left]![1] ? 1 : -1;
  return { left, right, way };
})();
const round = (c: Flat[], from: number, to: number, way: number) => {
  const out: Flat[] = [];
  for (let i = from; i !== to; i = (i + way + 48) % 48) out.push(c[i]!);
  return [...out, c[to]!];
};
/** A round body from z0 to z1: round the front of its foot, and back round the far side of its top. */
const body = (r: number, z0: number, z1: number) => {
  const { left, right, way } = EDGE;
  return `M${[...round(circle(r, z0), left, right, way), ...round(circle(r, z1), right, left, way)].map(pair).join("L")}Z`;
};
/** The front of a round wall between two places round it, 0 to 1 from its left side to its right. */
const wall = (r: number, z0: number, z1: number, a: number, b: number) => {
  const { left, right, way } = EDGE;
  const cut = (z: number) => {
    const all = round(circle(r, z), left, right, way);
    return all.slice(Math.round(a * (all.length - 1)), Math.round(b * (all.length - 1)) + 1);
  };
  return `M${[...cut(z0), ...cut(z1).reverse()].map(pair).join("L")}Z`;
};

/** Where each cube stands in its layer, and how it is turned a little, back ones first. */
const PLACES = [
  [15, -15.5],
  [-15.5, -14.5],
  [15.5, 14.5],
  [-14.5, 15],
] as const;
const AREA = Math.PI * (R / 10) ** 2;
/** How high the water stands, and how far the ice is lifted off the floor, mm. */
function levels(m: IceMoment, side: number, layers: number) {
  const pile = layers * side;
  const inTheWay = (4 * side * side) / (AREA * 100);
  const floating = ((m.ice + m.water) / AREA) * 10;
  const level = m.ice < 0.5 ? floating : Math.min(floating, (m.water / AREA / (1 - inTheWay)) * 10);
  return { level, lift: m.ice < 0.5 ? 0 : Math.max(0, level - 0.917 * pile) };
}
const cubePath = (u: number, x: number, z: number, s: number) => {
  const [u0, u1, x0, x1, z1] = [u - s / 2, u + s / 2, x - s / 2, x + s / 2, z + s];
  return {
    left: `${line([u0, x0, z], [u0, x1, z], [u0, x1, z1], [u0, x0, z1])}Z`,
    front: `${line([u0, x1, z], [u1, x1, z], [u1, x1, z1], [u0, x1, z1])}Z`,
    top: `${line([u0, x0, z1], [u1, x0, z1], [u1, x1, z1], [u0, x1, z1])}Z`,
  };
};

/** Drawn on a box's front in mm, from its top left corner, down it. */
const front = (b: { u0: number; x1: number; h: number }) => {
  const [a, r, d] = [at([b.u0, b.x1, b.h]), at([b.u0 + 1, b.x1, b.h]), at([b.u0, b.x1, b.h - 1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
};
const FACE = { supply: front(ART.supply), meter: front(ART.meter), heater: front(ART.heater) };
const DIAL = { x: 86, y: 33, r: 13 };
const pointer = (dial: number) => -135 + 270 * dial;
const wire = (from: Spot, to: Spot, c1: Flat, c2: Flat) => {
  const [a, b] = [at(from), at(to)];
  return `M${pair(a)}C${pair([a[0] + c1[0], a[1] + c1[1]])} ${pair([b[0] + c2[0], b[1] + c2[1]])} ${pair(b)}`;
};
const [PU, PX, PZ] = ART.probe;
const WIRES = {
  probe: wire(
    [PU, PX, PZ + 12],
    [ART.meter.u0 + 14, ART.meter.x0 + 18, ART.meter.h],
    [60, -46],
    [-6, -70],
  ),
  mains: wire([ART.supply.u1, -12, 14], [ART.heater.u0, -8, 14], [14, 8], [-12, 8]),
};
const BUBBLES = Array.from({ length: 26 }, (_, i) => {
  const a = i * 2.4;
  const r = R * 0.84 * Math.sqrt((i + 0.5) / 26);
  return {
    u: r * Math.cos(a),
    x: r * Math.sin(a),
    off: (i * 0.618) % 1,
    size: 1.8 + (i % 4) * 0.8,
  };
});
const PUFFS = Array.from({ length: 7 }, (_, i) => ({
  off: i / 7,
  sway: i * 1.7,
  wide: 11 + (i % 3) * 4,
}));
const never = () => () => {};
const DRAWN = { bench: { __html: ART.bench }, arm: { __html: ART.armArt } };

export function IceFigure(props: IceFigureProps) {
  const { mass, hear, moment, lagged, labels, pick, letters, onDial } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; dial: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const count = Math.max(1, Math.round(mass / CUBE_MASS));
  useEffect(() => {
    let was = "";
    return hear(() => {
      const el = host.current?.querySelector("svg");
      if (!el) return;
      const now = moment();
      const layers = Math.ceil(count / 4);
      const side = CUBE * Math.cbrt((now.ice / mass) * (mass / (count * CUBE_MASS)));
      const { level, lift } = levels(now, side, layers);
      // Only what has changed enough to see is drawn again.
      const key = `${f1(side)} ${f1(level)} ${count} ${lagged}`;
      if (key !== was) {
        was = key;
        el.querySelectorAll("[data-cube]").forEach((g, i) => {
          const layer = Math.floor(i / 4);
          const [u, x] = PLACES[(i + layer) % 4]!;
          const squeeze = side / CUBE;
          const d = cubePath(u * squeeze, x * squeeze, FLOOR + lift + layer * side, side * 0.97);
          for (const name of ["left", "front", "top"] as const)
            g.querySelector(`[data-side="${name}"]`)?.setAttribute(
              "d",
              now.ice < 0.5 ? "" : d[name],
            );
        });
        const wet = level > 0.3;
        for (const p of el.querySelectorAll("[data-water]"))
          p.setAttribute("d", wet ? body(R, FLOOR, FLOOR + level) : "");
        el.querySelector("[data-surface]")?.setAttribute("d", wet ? ring(R, FLOOR + level) : "");
      }
      el.querySelectorAll<SVGElement>("[data-bubble]").forEach((c, i) => {
        const b = BUBBLES[i]!;
        const on = now.boil > 0 && level > 2 && i < 6 + 20 * now.boil;
        c.style.display = on ? "" : "none";
        if (!on) return;
        const up = (b.off + now.phase * 0.35) % 1;
        const [x, y] = at([b.u, b.x, FLOOR + up * level]);
        c.setAttribute("cx", String(f1(x + 2 * Math.sin(up * 9 + i))));
        c.setAttribute("cy", String(f1(y)));
        c.setAttribute("r", String(f1(b.size * (0.6 + 0.8 * up))));
      });
      el.querySelectorAll<SVGElement>("[data-puff]").forEach((e, i) => {
        const p = PUFFS[i]!;
        e.style.display = now.boil > 0 ? "" : "none";
        if (now.boil === 0) return;
        const up = (p.off + now.phase * 0.12) % 1;
        const [x, y] = at([lagged ? -22 : 0, 0, TOP]);
        const spread = lagged ? 0.5 : 1;
        e.setAttribute("cx", String(f1(x + spread * 26 * Math.sin(p.sway + up * 2.4))));
        e.setAttribute("cy", String(f1(y - 8 - up * 96)));
        e.setAttribute("rx", String(f1(p.wide * spread * (0.7 + up))));
        e.setAttribute("ry", String(f1(p.wide * spread * 0.62 * (0.7 + up))));
        e.style.opacity = String(f1(10 * now.boil * 0.4 * Math.sin(Math.PI * up)) / 10);
      });
      for (const name of ["temperature", "energy"] as const) {
        const text = el.querySelector(`[data-digits="${name}"]`);
        if (text && text.textContent !== now[name]) text.textContent = now[name];
      }
    });
  }, [hear, moment, mass, count, lagged, drawn]);

  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ];
  };
  const onIt = (e: PointerEvent) => {
    const [x, y] = place(e);
    const [cx, cy] = at([ART.supply.u0 + DIAL.x, ART.supply.x1, ART.supply.h - DIAL.y]);
    return Math.hypot(x - cx, y - cy) < 42;
  };
  const drop = () => (held.current = null);
  const spots: Readonly<Record<string, Spot>> = {
    ...(ART.spots as unknown as Record<string, Spot>),
    beaker: [R, 10, FLOOR + 84],
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = spots[group];
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x + (group === "beaker" ? 16 : 0)), y: f1(y - 14) }];
      });
  return (
    <div
      ref={host}
      className="iso-stage is-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onIt(e)) return;
        held.current = { x: place(e)[0], dial: props.dial };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = onIt(e) ? "ew-resize" : "";
          return;
        }
        const dial = held.current.dial + (place(e)[0] - held.current.x) / 280;
        onDial(Math.max(0, Math.min(1, dial)));
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg is-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN.bench} />
          <path className="is-wire" d={WIRES.mains} />
          <g className="is-part" data-kind="supply" transform={FACE.supply}>
            <rect className="is-lcd" x="6" y="9" width="60" height="20" rx="1.500" />
            <text className="is-digits" x="63" y="23.500" data-digits="power">
              {props.power}
            </text>
            <rect className="is-lcd" x="6" y="35" width="60" height="20" rx="1.500" />
            <text className="is-digits" data-small="" x="63" y="48.800" data-digits="energy" />
            <circle className="is-dial" cx={DIAL.x} cy={DIAL.y} r={DIAL.r} />
            <path
              className="is-pointer"
              data-dial=""
              d={`M${DIAL.x} ${DIAL.y - 4}V${DIAL.y - 11}`}
              transform={`rotate(${f1(pointer(props.dial))} ${DIAL.x} ${DIAL.y})`}
            />
          </g>
          <g className="is-part" data-kind="heater" transform={FACE.heater}>
            <circle className="is-lamp" cx="108" cy="17" r="4" />
          </g>
          <g className="is-part" data-kind="thermometer" transform={FACE.meter}>
            <rect className="is-lcd" x="8" y="12" width="80" height="28" rx="1.500" />
            <text className="is-digits" data-big="" x="84" y="32.500" data-digits="temperature" />
          </g>
          <g className="is-part" data-kind="beaker">
            <path className="is-glass" d={body(R + 2, ART.plate, TOP)} />
            <path className="is-glass" d={ring(R + 2, TOP)} />
            <path className="is-water" data-back="" data-water="" />
            <path className="is-probe" d={line([PU, PX, PZ], [PU, PX, FLOOR + 12])} />
            {Array.from({ length: count }, (_, i) => (
              <g key={i} className="is-cube" data-cube={i}>
                <path data-side="left" />
                <path data-side="front" />
                <path data-side="top" />
              </g>
            ))}
            <path className="is-water" data-water="" />
            <path className="is-surface" data-surface="" />
            {BUBBLES.map((_, i) => (
              <circle key={i} className="is-bubble" data-bubble={i} style={{ display: "none" }} />
            ))}
            {lagged && (
              <>
                {/* Cut away in front, so that what is inside is seen. */}
                <path className="is-lagging" d={wall(R + 9, ART.plate, TOP - 4, 0, 0.2)} />
                <path
                  className="is-lagging"
                  data-shade=""
                  d={wall(R + 9, ART.plate, TOP - 4, 0.8, 1)}
                />
                <path className="is-lid" data-side="" d={body(R + 5, TOP, TOP + 5)} />
                <path className="is-lid" d={ring(R + 5, TOP + 5)} />
                <path className="is-probe" d={line([PU, PX, PZ], [PU, PX, TOP + 5])} />
              </>
            )}
            <path className="is-shine" d={body(R + 2, ART.plate, TOP)} />
            <path
              className="is-gleam"
              d={line([R * 0.8, R * 0.6, FLOOR + 12], [R * 0.8, R * 0.6, TOP - 12])}
            />
          </g>
          {PUFFS.map((_, i) => (
            <ellipse key={i} className="is-steam" data-puff={i} style={{ display: "none" }} />
          ))}
          <g dangerouslySetInnerHTML={DRAWN.arm} />
          <path className="is-wire" data-thin="" d={WIRES.probe} />
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="is-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="is-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
