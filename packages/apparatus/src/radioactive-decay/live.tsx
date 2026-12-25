"use client";

/**
 * Radioactive decay, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/radioactive-decay/build.mjs. The Geiger tube slides on its rail, so it is drawn here, with
 * its lead, what the counter shows and what flies off the source.
 *
 * It is controlled: the screen owns the set-up, and this reports how far the visitor slides the tube.
 */
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { DECAY_ART as ART } from "./art";

export interface DecayMoment {
  readonly counts: string;
  readonly rate: string;
  /** 0 to 1: how much flies off the source. */
  readonly active: number;
  /** Goes on while the run does. */
  readonly phase: number;
}
export interface DecayFigureProps {
  /** From the source to the tube's window, cm. */
  readonly distance: number;
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => DecayMoment;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Slid to so many cm from the source. */
  readonly onSlide: (distance: number) => void;
}
type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;
const { u: SU, z: Z } = ART.source;
const ring = (u: number, r: number): Flat[] =>
  Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * 2 * Math.PI;
    return at([u, r * Math.cos(a), Z + r * Math.sin(a)]);
  });
/** The outline round some points. */
function hull(points: readonly Flat[]): Flat[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Flat[]) => {
    const out: Flat[] = [];
    for (const q of list) {
      while (out.length > 1 && turn(out.at(-2)!, out.at(-1)!, q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
const drum = (u0: number, u1: number, r: number) => closed(hull([...ring(u0, r), ...ring(u1, r)]));
/** The tube with its window at the source, to be slid away to the left: mm. */
const TUBE = { long: 96, r: 13, neck: 8 };
const back = SU - TUBE.long;
const DRAWN_TUBE = {
  body: drum(back, SU, TUBE.r),
  mouth: drum(SU - 5, SU, TUBE.r + 1.6),
  face: closed(ring(back, TUBE.r)),
  neck: drum(back - 12, back, TUBE.neck),
  end: closed(ring(back - 12, TUBE.neck)),
  streak: `M${pair(at([back + 4, TUBE.r * 0.4, Z + TUBE.r * 0.8]))}L${pair(at([SU - 8, TUBE.r * 0.4, Z + TUBE.r * 0.8]))}`,
};
const block = (u0: number, u1: number, x0: number, x1: number, z0: number, z1: number) => ({
  left: closed([at([u0, x0, z0]), at([u0, x1, z0]), at([u0, x1, z1]), at([u0, x0, z1])]),
  front: closed([at([u0, x1, z0]), at([u1, x1, z0]), at([u1, x1, z1]), at([u0, x1, z1])]),
  top: closed([at([u0, x0, z1]), at([u1, x0, z1]), at([u1, x1, z1]), at([u0, x1, z1])]),
});
const CARRIAGE = block(back + 22, back + 66, -20, 20, ART.rail, Z - TUBE.r + 3);
const ONE = [0, 1].map((i) => at([1, 0, 0])[i]! - at([0, 0, 0])[i]!) as [number, number];

/** Drawn on a box's front in mm, from its top left corner, down it. */
const front = (u0: number, x1: number, h: number) => {
  const [a, r, d] = [at([u0, x1, h]), at([u0 + 1, x1, h]), at([u0, x1, h - 1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
};
const FACE = {
  counter: front(ART.counter.u0, ART.counter.x1, ART.counter.h),
  source: front(SU + 3, 24, 78),
};
/** The sign for radiation, about its middle. */
const BLADES = [90, 210, 330]
  .map((deg) => {
    const p = (r: number, d: number) => {
      const a = ((deg + d) * Math.PI) / 180;
      return `${f1(r * Math.cos(a))} ${f1(-r * Math.sin(a))}`;
    };
    return `M${p(2.4, 30)}L${p(7.4, 30)}A7.4 7.4 0 0 1 ${p(7.4, -30)}L${p(2.4, -30)}A2.4 2.4 0 0 0 ${p(2.4, 30)}Z`;
  })
  .join("");
const FLYING = Array.from({ length: 30 }, (_, i) => {
  // Every way that leads away from the block of lead.
  const [a, b] = [((i * 0.618) % 1) * 2 - 1, ((i * 0.382 + 0.1) % 1) * 2 - 1];
  const long = Math.hypot(1, 1.5 * a, 1.1 * b);
  return { way: [-1 / long, (1.5 * a) / long, (1.1 * b) / long] as const, off: (i * 0.271) % 1 };
});
const never = () => () => {};
const DRAWN = { __html: ART.bench };

export function DecayFigure(props: DecayFigureProps) {
  const { distance, hear, moment, labels, pick, letters, onSlide } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; distance: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  useEffect(
    () =>
      hear(() => {
        const el = host.current;
        if (!el) return;
        const now = moment();
        for (const name of ["counts", "rate"] as const) {
          const text = el.querySelector(`[data-digits="${name}"]`);
          if (text && text.textContent !== now[name]) text.textContent = now[name];
        }
        el.querySelectorAll<SVGElement>("[data-flies]").forEach((c, i) => {
          const f = FLYING[i]!;
          const on = i < Math.ceil(now.active * FLYING.length) && now.active > 0;
          c.style.display = on ? "" : "none";
          if (!on) return;
          const out = (f.off + now.phase * 0.5) % 1;
          const far = 4 + out * 74;
          const [x, y] = at([SU + f.way[0] * far, f.way[1] * far, Z + f.way[2] * far]);
          c.setAttribute("cx", String(f1(x)));
          c.setAttribute("cy", String(f1(y)));
          c.style.opacity = String(f1(10 * (1 - out)) / 10);
        });
      }),
    [hear, moment, drawn],
  );
  const place = (e: PointerEvent) => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ] as const;
  };
  const off = -distance * 10;
  const onTube = (e: PointerEvent) => {
    const [x, y] = place(e);
    const u = (x - at([0, 0, Z])[0]) / ONE[0];
    const line = at([u, 0, Z])[1];
    return u > back - 14 + off && u < SU + off + 4 && y > line - 34 && y < line + 62;
  };
  const drop = () => (held.current = null);
  const rear = at([back - 12 + off, 0, Z]);
  const plug = at([ART.counter.u1 - 16, ART.counter.x0 + 14, ART.counter.h]);
  const lead = `M${pair(rear)}C${pair([rear[0] - 46, rear[1] + 2])} ${pair([plug[0] - 10, plug[1] - 66])} ${pair(plug)}`;
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot: Spot | undefined =
          group === "tube"
            ? [SU + off - 50, 0, Z + TUBE.r]
            : (ART.spots[group as keyof typeof ART.spots] as Spot | undefined);
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - (group === "rail" ? -14 : 14)) }];
      });
  return (
    <div
      ref={host}
      className="iso-stage rd-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onTube(e)) return;
        held.current = { x: place(e)[0], distance };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = onTube(e) ? "ew-resize" : "";
          return;
        }
        onSlide(held.current.distance - (place(e)[0] - held.current.x) / ONE[0] / 10);
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg rd-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN} />
          <g className="rd-part" data-kind="source" transform={FACE.source}>
            <rect className="rd-sign" x="2" y="8" width="20" height="20" rx="1" />
            <g transform="translate(12 18)">
              <path className="rd-blades" d={BLADES} />
              <circle className="rd-blades" r="1.500" />
            </g>
          </g>
          {FLYING.map((_, i) => (
            <circle key={i} className="rd-ray" data-flies={i} r="2" style={{ display: "none" }} />
          ))}
          <g
            className="rd-part"
            data-kind="tube"
            data-tube=""
            transform={`translate(${f1(ONE[0] * off)} ${f1(ONE[1] * off)})`}
          >
            <path className="rd-carriage" data-side="left" d={CARRIAGE.left} />
            <path className="rd-carriage" data-side="front" d={CARRIAGE.front} />
            <path className="rd-carriage" d={CARRIAGE.top} />
            <path className="rd-tube" d={DRAWN_TUBE.body} />
            <path className="rd-tube" data-mouth="" d={DRAWN_TUBE.mouth} />
            <path className="rd-streak" d={DRAWN_TUBE.streak} />
            <path className="rd-tube" data-face="" d={DRAWN_TUBE.face} />
            <path className="rd-neck" d={DRAWN_TUBE.neck} />
            <path className="rd-neck" data-face="" d={DRAWN_TUBE.end} />
          </g>
          <path className="rd-wire" d={lead} />
          <g className="rd-part" data-kind="counter" transform={FACE.counter}>
            <rect className="rd-lcd" x="7" y="9" width="102" height="25" rx="1.500" />
            <text className="rd-digits" data-big="" x="105" y="27.500" data-digits="counts" />
            <rect className="rd-lcd" x="7" y="40" width="102" height="16" rx="1.500" />
            <text className="rd-digits" data-small="" x="105" y="51.800" data-digits="rate" />
          </g>
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="rd-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="rd-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
