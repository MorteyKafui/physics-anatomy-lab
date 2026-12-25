"use client";

/**
 * What cannot be seen, far slower than it is: the charge that moves to and fro round the circuit, with
 * the coil's field and the capacitor's plates, and under it the p.d.s as arrows that turn once a cycle.
 * How high an arrow's tip stands is that p.d. at the moment; end to end the parts' make the supply's.
 */
import { useEffect, useRef } from "react";

import { hasCan, hasCoil, type Parts } from "./live";

/** An arrow: its length, and how far it is round from the supply's, radians, ahead more than 0. */
export interface Turning {
  readonly size: number;
  readonly ahead: number;
}
export interface AcInsideMoment {
  /** How far round the supply is, radians. */
  readonly turn: number;
  /** How far the charge has gone from its middle, and the current, −1 to 1 of the most here. */
  readonly charge: number;
  readonly current: number;
  readonly reads: string;
}
export interface AcInsideProps {
  readonly parts: Parts;
  /** Each p.d., in volts. */
  readonly arrows: Readonly<Record<"supply" | "resistor" | "coil" | "capacitor", Turning>>;
  /** How far the charge goes to and fro is drawn, 0 to 1. */
  readonly flow: number;
  readonly moves: boolean;
  readonly values: { readonly resistor: string; readonly coil: string; readonly capacitor: string };
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => AcInsideMoment;
  readonly words: Readonly<
    Record<"title" | "supply" | "resistor" | "coil" | "capacitor" | "slow", string>
  >;
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
const LONG = 68;
const LOOP = "M40 96V30H280V96Z";
const COIL = "M150 30c0 -14 14 -14 14 0c0 -14 14 -14 14 0c0 -14 14 -14 14 0c0 -14 14 -14 14 0";

export function AcInside(p: AcInsideProps) {
  const host = useRef<HTMLDivElement>(null);
  const { hear, moment, flow, parts, moves } = p;
  useEffect(
    () =>
      hear(() => {
        const el = host.current;
        if (!el) return;
        const now = moment();
        // Turning the other way from a clock's hands, as mathematics has it.
        el.querySelector("[data-turns]")?.setAttribute(
          "transform",
          `rotate(${f1((-now.turn * 180) / Math.PI)})`,
        );
        const dots = el.querySelector<SVGElement>(".ac-charge");
        if (dots) dots.style.strokeDashoffset = String(f1(-now.charge * flow * 30));
        const field = el.querySelector<SVGElement>("[data-field]");
        if (field) field.style.opacity = String(f1(Math.abs(now.current) * flow * 10) / 10);
        for (const side of [1, -1]) {
          const plate = el.querySelector<SVGElement>(`[data-plate="${side}"]`);
          if (!plate) continue;
          plate.style.opacity = String(f1(Math.abs(now.charge) * 10) / 10);
          const text = now.charge * side > 0 ? "+ + +" : "− − −";
          if (plate.textContent !== text) plate.textContent = text;
        }
        const reads = el.querySelector("[data-reads]");
        if (reads && reads.textContent !== now.reads) reads.textContent = now.reads;
      }),
    [hear, moment, flow, parts, moves],
  );
  const most = Math.max(...Object.values(p.arrows).map((a) => a.size), 1e-9);
  const shown = (["coil", "capacitor", "resistor", "supply"] as const).filter(
    (id) => (id !== "coil" || hasCoil(parts)) && (id !== "capacitor" || hasCan(parts)),
  );
  return (
    <div className="ac-in" ref={host}>
      <span className="ac-in-title">
        {p.words.title}
        <span className="ac-in-reads" data-reads="" />
      </span>
      <svg viewBox="0 0 320 268" role="img" aria-label={p.label}>
        <path className="ac-path" d={LOOP} />
        {moves && <path className="ac-charge" d={LOOP} />}
        <circle className="ac-shape" cx="40" cy="63" r="13" />
        <path className="ac-path" d="M33 63c2.5 -7 5 -7 7 0s4.500 7 7 0" />
        <rect className="ac-shape" x="78" y="23" width="40" height="14" />
        <text x="98" y="53">
          {p.values.resistor}
        </text>
        {hasCoil(parts) && (
          <>
            <path className="ac-gap" d="M150 30H206" />
            <path className="ac-path" data-coil="" d={COIL} />
            <g data-field="" className="ac-field">
              <path d="M144 34C128 2 228 2 212 34M138 34C116 -12 240 -12 218 34" />
            </g>
            <text x="178" y="53">
              {p.values.coil}
            </text>
          </>
        )}
        {hasCan(parts) && (
          <>
            <path className="ac-gap" d="M280 58V68" />
            <path className="ac-path" data-thick="" d="M264 58H296M264 68H296" />
            <text className="ac-sign" data-plate="1" x="298" y="52" />
            <text className="ac-sign" data-plate="-1" x="298" y="82" />
            <text x="258" y="67" textAnchor="end" data-end="">
              {p.values.capacitor}
            </text>
          </>
        )}
        <g transform="translate(160 188)">
          <circle className="ac-ring" r={LONG} />
          <path className="ac-ring" d={`M${-LONG - 8} 0H${LONG + 8}`} />
          <g data-turns="">
            {shown.map((id) => {
              const { size, ahead } = p.arrows[id];
              const long = (size / most) * LONG;
              const head = Math.min(9, long * 0.6);
              return (
                <g key={id} data-arrow={id} transform={`rotate(${f1((-ahead * 180) / Math.PI)})`}>
                  <path d={`M0 0H${f1(Math.max(0, long - head))}`} />
                  <path
                    data-head=""
                    d={`M${f1(long)} 0L${f1(long - head)} ${f1(-head * 0.45)}V${f1(head * 0.45)}Z`}
                  />
                </g>
              );
            })}
          </g>
        </g>
      </svg>
      <ul className="ac-key">
        {[...shown].reverse().map((id) => (
          <li key={id} data-kind={id}>
            {p.words[id]}
          </li>
        ))}
        <li data-note="">{p.words.slow}</li>
      </ul>
    </div>
  );
}
