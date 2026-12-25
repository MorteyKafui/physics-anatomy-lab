"use client";

/**
 * The same bench from straight above, at the height of the spheres' middles, with what cannot be seen:
 * the field's lines, places of equal volts, the charge on the metal, and the arrows at the probe. The
 * app works them out from the model and hands them over as paths, in centimetres, y up the page.
 */
import { useRef, type KeyboardEvent, type PointerEvent } from "react";

import { NAMES, tint, type FieldSetup, type Movable } from "./live";

export interface Arrow {
  readonly x: number;
  readonly y: number;
}
export interface FieldMapProps {
  readonly setup: FieldSetup;
  /** The field's lines, as paths, and where along each its arrowhead is and which way it goes. */
  readonly lines: string;
  readonly heads: readonly { readonly x: number; readonly y: number; readonly angle: number }[];
  /** Places of equal volts, and those with the probe's volts. */
  readonly levels: string;
  readonly here: string;
  /** Charge on the metal: a + or a − at each. */
  readonly charge: readonly { readonly x: number; readonly y: number; readonly plus: boolean }[];
  /** The field at the probe, and what each sphere alone would give, as arrows in cm. */
  readonly arrow: Arrow | null;
  readonly parts: readonly Arrow[];
  /** The push on each sphere, as arrows in cm. */
  readonly pushes: readonly (Arrow | null)[];
  readonly reads: string;
  readonly words: {
    readonly title: string;
    readonly probe: string;
    readonly sphere: (name: string, q: number) => string;
  };
  /** The whole map in words. */
  readonly label: string;
  readonly onMove: (what: Movable, x: number, y: number) => void;
}

/** Half of what is seen, cm. */
export const REACH = 20;
const RADIUS = 2;
const n2 = (v: number) => Math.round(v * 100) / 100;

function Pointer({ from, to, kind }: { from: Arrow; to: Arrow; kind: string }) {
  const long = Math.hypot(to.x, to.y);
  if (long < 0.05) return null;
  const [ux, uy] = [to.x / long, to.y / long];
  const head = Math.min(1.1, long * 0.6);
  const [ex, ey] = [from.x + to.x, from.y + to.y];
  const [bx, by] = [ex - ux * head, ey - uy * head];
  const w = head * 0.42;
  return (
    <g className="ef-arrow" data-kind={kind}>
      <path d={`M${n2(from.x)} ${n2(-from.y)}L${n2(bx)} ${n2(-by)}`} />
      <path
        data-head=""
        d={`M${n2(ex)} ${n2(-ey)}L${n2(bx - uy * w)} ${n2(-(by + ux * w))}L${n2(bx + uy * w)} ${n2(-(by - ux * w))}Z`}
      />
    </g>
  );
}

/** Where an arrow leaves a sphere: at its rim, on the side it points to. */
function rimOf(b: Arrow, to: Arrow): Arrow {
  const long = Math.hypot(to.x, to.y) || 1;
  return { x: b.x + (to.x / long) * RADIUS, y: b.y + (to.y / long) * RADIUS };
}

const STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

export function FieldMap(props: FieldMapProps) {
  const { setup: s, words } = props;
  const svg = useRef<SVGSVGElement>(null);
  const grip = useRef<Arrow>({ x: 0, y: 0 });
  const place = (e: PointerEvent): Arrow => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x, y: -p.y };
  };
  /** What makes a thing on the map movable by hand and by the keys. */
  const moves = (what: Movable, x: number, y: number, label: string) => ({
    tabIndex: 0,
    role: "button",
    "aria-label": label,
    className: "ef-move",
    transform: `translate(${n2(x)} ${n2(-y)})`,
    onPointerDown: (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0) return;
      const p = place(e);
      grip.current = { x: x - p.x, y: y - p.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGGElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const p = place(e);
      props.onMove(what, p.x + grip.current.x, p.y + grip.current.y);
    },
    onKeyDown: (e: KeyboardEvent) => {
      const step = STEPS[e.key];
      if (!step) return;
      e.preventDefault();
      const by = e.shiftKey ? 2 : 0.5;
      props.onMove(what, x + step[0] * by, y + step[1] * by);
    },
  });
  const { probe } = s;
  // The reading keeps clear of the arrow, and inside the map: on a phone it is almost half as wide.
  const arrow = props.arrow ?? { x: 0, y: 0 };
  const right = probe.x < -2 || (probe.x <= 2 && arrow.x <= 0);
  const low = probe.y > 14 || (probe.y > -14 && arrow.y > 1);
  return (
    <div className="ef-map">
      <span className="ef-map-title">{words.title}</span>
      <svg
        ref={svg}
        viewBox={`${-REACH} ${-REACH} ${2 * REACH} ${2 * REACH}`}
        role="group"
        aria-label={props.label}
      >
        <path className="ef-levels" d={props.levels} />
        <path className="ef-lines" d={props.lines} />
        {props.heads.map((h, i) => (
          <path
            key={i}
            className="ef-head"
            d="M.42 0L-.3 .3L-.3 -.3Z"
            transform={`translate(${n2(h.x)} ${n2(-h.y)}) rotate(${n2(-h.angle)})`}
          />
        ))}
        <path className="ef-here" d={props.here} />
        {s.plates &&
          [-1, 1].map((side) => (
            <rect
              key={side}
              className="ef-plate"
              x={(side * s.plates!.gap) / 2 - 0.18}
              y={-10}
              width="0.36"
              height="20"
              style={{ fill: tint(-side).fill }}
            />
          ))}
        {!s.plates &&
          s.spheres.map((b, i) => (
            <g key={i} {...moves(i, b.x, b.y, words.sphere(NAMES[i]!, b.q))} data-move={i}>
              <circle r={RADIUS + 0.9} fill="transparent" />
              <circle className="ef-metal" r={RADIUS} />
              <circle className="ef-tint" r={RADIUS} style={tint(b.q)} />
              <text y="0.55">{NAMES[i]}</text>
            </g>
          ))}
        {props.charge.map((c, i) => (
          <path
            key={i}
            className="ef-charge"
            data-plus={c.plus ? "" : undefined}
            d={`M${n2(c.x - 0.26)} ${n2(-c.y)}h.52${c.plus ? `M${n2(c.x)} ${n2(-c.y - 0.26)}v.52` : ""}`}
          />
        ))}
        {props.pushes.map((p, i) =>
          p && s.spheres[i] ? (
            <Pointer key={i} from={rimOf(s.spheres[i], p)} to={p} kind="push" />
          ) : null,
        )}
        {props.parts.map((p, i) => (
          <Pointer key={i} from={probe} to={p} kind={`part${i}`} />
        ))}
        {props.arrow && <Pointer from={probe} to={props.arrow} kind="field" />}
        <g
          {...moves("probe", probe.x, probe.y, `${words.probe}: ${props.reads}`)}
          data-move="probe"
        >
          <circle r="2" fill="transparent" />
          <circle className="ef-probe" r="0.55" />
        </g>
        <text
          className="ef-reads"
          x={n2(probe.x + (right ? 1 : -1))}
          y={n2(-probe.y + (low ? 2.4 : -1.4))}
          textAnchor={right ? "start" : "end"}
        >
          {props.reads}
        </text>
      </svg>
    </div>
  );
}
