"use client";

/**
 * What cannot be seen. For the magnet: a cut through the coil, with the magnet's field going through
 * it, the current it drives in the turns, the poles the coil then has, and its push on the magnet. For
 * the generator: its coil from the end of the shaft, with the field across it.
 */
import { useEffect, useRef } from "react";

import { COIL, LOOP, MAGNET } from "./live";

export interface CoilInsideMoment {
  readonly place: number;
  readonly angle: number;
  /** The current in the turns as a share of the most there is to show, −1 to 1. */
  readonly flow: number;
  /** The coil's push on the magnet, mN, more than 0 to the right. */
  readonly push: number;
  readonly reads: string;
}
export interface CoilInsideProps {
  readonly kind: "push" | "turn";
  /** How thick the wire lies on the coil, mm. */
  readonly deep: number;
  readonly south: boolean;
  /** The field's lines as a path, mm: round the magnet, or across the gap. Empty while put away. */
  readonly lines: string;
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => CoilInsideMoment;
  readonly words: {
    readonly title: string;
    readonly field: string;
    readonly current: string;
    readonly push: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
const arrow = (x: number, y: number, long: number) => {
  if (Math.abs(long) < 1.5) return "";
  const way = Math.sign(long);
  const head = Math.min(6, Math.abs(long) * 0.6);
  const b = x + long - way * head;
  return `M${f1(x)} ${y - 1}H${f1(b)}V${y - 3.4}L${f1(x + long)} ${y}L${f1(b)} ${y + 3.4}V${y + 1}H${f1(x)}Z`;
};
/** The two sides of a cut coil: the current comes toward us in one and goes away in the other. */
function Side({ y, w, h, side }: { y: number; w: number; h: number; side: "a" | "b" }) {
  return (
    <g data-cut={side} transform={`translate(0 ${f1(y)})`}>
      <rect className="mc-cut" x={-w / 2} y={-h / 2} width={w} height={h} />
      <circle className="mc-flow" data-toward="" r="2.4" />
      <path className="mc-flow" data-away="" d="M-2 -2L2 2M-2 2L2 -2" />
    </g>
  );
}

export function CoilInside({
  kind,
  deep,
  south,
  lines,
  hear,
  moment,
  words,
  label,
}: CoilInsideProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      hear(() => {
        const el = host.current;
        if (!el) return;
        const now = moment();
        el.querySelector("[data-moves]")?.setAttribute(
          "transform",
          kind === "push"
            ? `translate(${f1(now.place)} 0)`
            : `rotate(${f1((now.angle * 180) / Math.PI)})`,
        );
        const strength = Math.min(1, Math.abs(now.flow));
        // Seen from the side, a current that makes a field to the right comes out of the top.
        for (const [side, way] of [
          ["a", now.flow],
          ["b", -now.flow],
        ] as const)
          for (const [name, on] of [
            ["toward", way > 0],
            ["away", way < 0],
          ] as const) {
            const mark = el.querySelector<SVGElement>(`[data-cut="${side}"] [data-${name}]`);
            if (mark)
              mark.style.opacity = on && strength > 0.02 ? String(0.35 + 0.65 * strength) : "0";
          }
        for (const [side, way] of [
          ["left", -now.flow],
          ["right", now.flow],
        ] as const) {
          const pole = el.querySelector<SVGElement>(`[data-coil-pole="${side}"]`);
          if (!pole) continue;
          pole.style.opacity = strength > 0.06 ? "1" : "0";
          const text = way > 0 ? "N" : "S";
          if (pole.textContent !== text) pole.textContent = text;
          pole.dataset.pole = text;
        }
        el.querySelector("[data-push]")?.setAttribute(
          "d",
          arrow(
            now.place + (Math.sign(now.push) * MAGNET.length) / 2,
            0,
            Math.sign(now.push) * Math.min(46, Math.sqrt(Math.abs(now.push)) * 9),
          ),
        );
        const reads = el.querySelector("[data-reads]");
        if (reads && reads.textContent !== now.reads) reads.textContent = now.reads;
      }),
    [hear, moment, kind, deep, south],
  );
  const half = MAGNET.length / 2;
  // A thin coil is drawn no thinner than its marks can be seen on.
  const thick = Math.max(6, deep);
  const [lead, tail] = south ? ["S", "N"] : ["N", "S"];
  return (
    <div className="mc-in" ref={host} data-kind={kind}>
      <span className="mc-in-title">
        {words.title}
        <span className="mc-in-reads" data-reads="" />
      </span>
      {kind === "push" ? (
        <svg viewBox="-148 -76 296 152" role="img" aria-label={label}>
          <defs>
            {/* The lines go on for ever; drawn, they fade before they stop. */}
            <radialGradient id="mc-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="66">
              <stop offset="0.55" stopColor="#9fb4d6" />
              <stop offset="0.97" stopColor="#9fb4d6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g data-moves="">
            <path className="mc-lines" data-fades="" d={lines} />
            <rect
              className="mc-bar"
              data-pole={tail}
              x={-half}
              y={-MAGNET.radius}
              width={half}
              height={MAGNET.radius * 2}
            />
            <rect
              className="mc-bar"
              data-pole={lead}
              x="0"
              y={-MAGNET.radius}
              width={half}
              height={MAGNET.radius * 2}
            />
            <text className="mc-on" x={-half * 0.68} y="3.4">
              {tail}
            </text>
            <text className="mc-on" x={half * 0.68} y="3.4">
              {lead}
            </text>
          </g>
          <path className="mc-push" data-push="" />
          <Side y={-COIL.radius} w={COIL.wide} h={thick} side="a" />
          <Side y={COIL.radius} w={COIL.wide} h={thick} side="b" />
          <text className="mc-coil-pole" data-coil-pole="left" x="-15" y="-27" />
          <text className="mc-coil-pole" data-coil-pole="right" x="15" y="-27" />
        </svg>
      ) : (
        <svg viewBox="-62 -42 124 84" role="img" aria-label={label}>
          <path className="mc-lines" d={lines} />
          {([-1, 1] as const).map((side) => (
            <g key={side}>
              <rect
                className="mc-bar"
                data-pole={side < 0 ? "N" : "S"}
                x={side < 0 ? -54 : 28}
                y="-32"
                width="26"
                height="64"
              />
              <text className="mc-on" x={side * 41} y="3.4">
                {side < 0 ? "N" : "S"}
              </text>
            </g>
          ))}
          <g data-moves="">
            <path className="mc-frame" d={`M0 ${-LOOP.wide / 2}V${LOOP.wide / 2}`} />
            <circle className="mc-hub" r="2.6" />
            <Side y={-LOOP.wide / 2} w={8} h={8} side="a" />
            <Side y={LOOP.wide / 2} w={8} h={8} side="b" />
          </g>
        </svg>
      )}
      <ul className="mc-key">
        <li data-kind="field">{words.field}</li>
        <li data-kind="current">{words.current}</li>
        {kind === "push" && <li data-kind="push">{words.push}</li>}
      </ul>
    </div>
  );
}
