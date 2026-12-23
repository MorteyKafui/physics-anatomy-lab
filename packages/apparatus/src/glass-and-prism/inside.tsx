"use client";

/**
 * The paper seen from straight above (ADR 0061's second half of the stage), as a student draws it: the
 * ray, the normal and the two angles. The dashes are waves: in glass they are closer together and go
 * more slowly by the same share, which is why the ray bends. Every path comes from @pa/physics.
 */
import type { Spot } from "@pa/physics";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { byColour, edgeOf, endOf, LAMP, raysOf, type GlassSetup } from "./light";
import { angleFrom } from "./live";

export interface GlassInsideWords {
  readonly title: string;
  readonly normal: string;
}

export interface GlassInsideProps {
  readonly setup: GlassSetup;
  /** The angle the light goes on at past where it is measured, or undefined where none does. */
  readonly next: number | undefined;
  readonly angles: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly onAngle: (deg: number) => void;
  readonly words: GlassInsideWords;
}

/** How much of the paper is seen each side of where the light meets the glass, mm. */
const [ACROSS, DEEP] = [128, 128];
/** A wave in air as drawn, mm, and seconds for it to pass. */
const [WAVE, PERIOD] = [9, 0.55];

export function GlassInside({
  setup: s,
  next,
  angles,
  paused,
  still,
  onAngle,
  words,
}: GlassInsideProps) {
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const slim = w < 380;
  const [top, foot] = [36, h - 66]; // the tray of tools lies over the foot of the view
  const k = Math.min(w / (2 * ACROSS), (foot - top) / (2 * DEEP));
  const [cx, cy] = [w / 2, (top + foot) / 2];
  const x = (mm: number) => cx + mm * k;
  const y = (mm: number) => cy - mm * k;
  const f1 = (v: number) => v.toFixed(1);
  const line = (a: Spot, b: Spot) => `M${f1(x(a[0]))} ${f1(y(a[1]))}L${f1(x(b[0]))} ${f1(y(b[1]))}`;
  const [wide, deep] = [w / 2 / k, (foot - top) / 2 / k];
  const rays = w > 0 && k > 0 ? raysOf(s) : [];

  /** An arc from the normal to a ray, `turn` 0 for the way back up and 180 for the way on, down. */
  const arc = (deg: number, r: number, down: boolean) => {
    const a = (deg * Math.PI) / 180;
    const sign = down ? 1 : -1;
    const [ex, ey] = [sign * r * Math.sin(a), -sign * r * Math.cos(a)];
    return `M${f1(x(0))} ${f1(y(-sign * r))}A${f1(r * k)} ${f1(r * k)} 0 0 ${0} ${f1(x(ex))} ${f1(y(ey))}`;
  };
  const word = (deg: number, r: number, down: boolean): Spot => {
    const a = (deg * Math.PI) / 360;
    const sign = down ? 1 : -1;
    return [sign * r * Math.sin(a), -sign * r * Math.cos(a)];
  };
  const shown = (deg: number, r: number, down: boolean, name: string) => {
    const [px, py] = word(Math.max(deg, 16), r + (slim ? 15 : 13), down);
    return (
      <g data-angle={name}>
        <path className="gp-arc" d={arc(deg, r, down)} />
        <text className="gp-in-angle" x={x(px)} y={y(py) + 5} textAnchor="middle">
          {`${name} ${deg.toFixed(slim ? 0 : 1)}°`}
        </text>
      </g>
    );
  };
  return (
    <div
      ref={box}
      className="gp-in"
      data-paused={paused || undefined}
      data-still={still || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const b = e.currentTarget.getBoundingClientRect();
        onAngle(angleFrom([(e.clientX - b.left - cx) / k, (cy - (e.clientY - b.top)) / k]));
      }}
    >
      {rays.length > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <path className="gp-in-normal" d={line([0, deep], [0, -deep])} />
          <path
            className="gp-in-glass"
            data-material={s.material}
            d={`${edgeOf(s.shape)
              .map(([a, b], i) => `${i ? "L" : "M"}${f1(x(a))} ${f1(y(b))}`)
              .join("")}Z`}
          />
          <g className="gp-in-rays">
            {byColour(rays).map(([ink, own]) => (
              <g key={ink} className="gp-in-colour" style={{ stroke: ink }}>
                {own.map((r, i) => {
                  const dash = (WAVE * k) / r.index;
                  return (
                    <path
                      key={i}
                      className="gp-in-ray"
                      d={line(r.from, endOf(r, wide, deep))}
                      opacity={r.strength.toFixed(2)}
                      style={
                        {
                          strokeDasharray: `${(dash * 0.68).toFixed(2)} ${(dash * 0.32).toFixed(2)}`,
                          "--gp-wave": `${dash.toFixed(2)}px`,
                          animationDuration: `${PERIOD}s`,
                        } as CSSProperties
                      }
                    />
                  );
                })}
              </g>
            ))}
          </g>
          <rect
            className="gp-in-lamp"
            x={-9 * k}
            y={-(LAMP + 30) * k}
            width={18 * k}
            height={30 * k}
            transform={`translate(${f1(cx)} ${f1(cy)}) rotate(${-s.angle})`}
          />
          {angles && (
            <>
              {shown(s.angle, 30, false, "i")}
              {next !== undefined && shown(next, 30, true, "r")}
            </>
          )}
          <text className="gp-in-title" x={slim ? 12 : 22} y={24}>
            {words.title}
          </text>
          {!slim && (
            <text x={x(0) - 8} y={foot - 4} textAnchor="end">
              {words.normal}
            </text>
          )}
        </svg>
      )}
    </div>
  );
}
