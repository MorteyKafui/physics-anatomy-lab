"use client";

/**
 * What the eye sees through the telescope, with its cross-wire, and what cannot be seen: the levels an
 * electron in hydrogen can be on, and the jump that is chosen. The higher levels are to scale; the
 * lowest is so far down that there is a break in the scale.
 */
import { colourFor, type Ray } from "./live";

export interface HydrogenInsideProps {
  readonly rays: readonly Ray[];
  readonly angle: number;
  /** eV of each level from the first, all less than 0. */
  readonly levels: readonly number[];
  readonly from: number;
  readonly to: number;
  /** The light of the jump, nm, and its colour if the eye can see it. */
  readonly seen: boolean;
  readonly wavelength: number;
  readonly shown: boolean;
  readonly words: {
    readonly title: string;
    readonly reads: string;
    readonly eyepiece: string;
    readonly levels: string;
    readonly jump: string;
    readonly free: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
/** Degrees that can be seen to each side of the cross-wire. */
export const FIELD = 1.5;
const EYE = { x: 100, y: 34, wide: 92, high: 26 };
/** Where the levels are drawn: 0 eV at `top`, and so many units to an electronvolt. */
const LADDER = { left: 36, right: 176, top: 88, scale: 19, bottom: 182 };
const heightOf = (energy: number, n: number) =>
  n === 1 ? LADDER.bottom : LADDER.top - energy * LADDER.scale;

export function HydrogenInside(p: HydrogenInsideProps) {
  const near = p.rays.filter((r) => Math.abs(r.angle - p.angle) < FIELD + 0.2);
  const ink = p.seen ? colourFor(p.wavelength) : "#b9c2cc";
  const [y0, y1] = [heightOf(p.levels[p.from - 1]!, p.from), heightOf(p.levels[p.to - 1]!, p.to)];
  const x = 104;
  return (
    <div className="lh-in">
      <span className="lh-in-title">
        {p.words.title}
        <span className="lh-in-reads">{p.words.reads}</span>
      </span>
      <svg viewBox="0 0 200 192" role="img" aria-label={p.label}>
        <defs>
          <clipPath id="lh-eye">
            <ellipse cx={EYE.x} cy={EYE.y} rx={EYE.wide} ry={EYE.high} />
          </clipPath>
        </defs>
        <ellipse className="lh-field" cx={EYE.x} cy={EYE.y} rx={EYE.wide} ry={EYE.high} />
        <g clipPath="url(#lh-eye)">
          {near.map((r) => {
            const at = EYE.x + ((r.angle - p.angle) / FIELD) * EYE.wide;
            return (
              <g key={r.id} data-seen={r.id}>
                <rect
                  x={f1(at - 4)}
                  y={EYE.y - EYE.high}
                  width="8"
                  height={2 * EYE.high}
                  style={{ fill: colourFor(r.wavelength), opacity: 0.22 * Math.sqrt(r.bright) }}
                />
                <rect
                  x={f1(at - 1)}
                  y={EYE.y - EYE.high}
                  width="2"
                  height={2 * EYE.high}
                  style={{
                    fill: colourFor(r.wavelength),
                    opacity: 0.35 + 0.65 * Math.sqrt(r.bright),
                  }}
                />
              </g>
            );
          })}
          <path
            className="lh-cross"
            d={`M${EYE.x} ${EYE.y - EYE.high}V${EYE.y + EYE.high}M${EYE.x - EYE.wide} ${EYE.y}H${EYE.x + EYE.wide}`}
          />
        </g>
        <text className="lh-small" x={EYE.x} y={EYE.y + EYE.high + 10} data-middle="">
          {p.words.eyepiece}
        </text>
        {p.shown && (
          <g data-levels="">
            <path className="lh-free" d={`M${LADDER.left} ${LADDER.top}H${LADDER.right}`} />
            <text className="lh-small" x={LADDER.right} y={LADDER.top - 2.5} data-end="">
              {p.words.free}
            </text>
            {p.levels.map((e, i) => {
              const n = i + 1;
              const y = heightOf(e, n);
              const on = n === p.from || n === p.to;
              // The high ones are too close for a name each: they are named by turns, left and right.
              const left = n % 2 === 0;
              if (!on && (n > 5 || (n === 5 && p.from === 7)))
                return (
                  <path
                    key={n}
                    className="lh-level"
                    d={`M${LADDER.left} ${f1(y)}H${LADDER.right}`}
                  />
                );
              return (
                <g key={n} data-level={n} data-on={on ? "" : undefined}>
                  <path className="lh-level" d={`M${LADDER.left} ${f1(y)}H${LADDER.right}`} />
                  <text
                    className="lh-n"
                    x={left ? LADDER.left - 3 : LADDER.right + 3}
                    y={f1(y + 3)}
                    data-end={left ? "" : undefined}
                  >
                    {n}
                  </text>
                </g>
              );
            })}
            <path
              className="lh-break"
              d={`M${LADDER.left + 6} ${LADDER.bottom - 14}l4 -3l4 6l4 -6l4 3M${LADDER.right - 22} ${LADDER.bottom - 14}l4 -3l4 6l4 -6l4 3`}
            />
            <path
              className="lh-jump"
              style={{ stroke: ink }}
              d={`M${x} ${f1(y0)}V${f1(y1 - Math.min(5, (y1 - y0) * 0.6))}`}
            />
            <path
              style={{ fill: ink }}
              d={(() => {
                const h = Math.min(5, (y1 - y0) * 0.6);
                return `M${x} ${f1(y1)}L${f1(x - h * 0.5)} ${f1(y1 - h)}H${f1(x + h * 0.5)}Z`;
              })()}
            />
            <circle className="lh-electron" cx={x} cy={f1(y0)} r="2.6" />
            <text className="lh-small" x={x + 7} y={LADDER.bottom - 22} style={{ fill: ink }}>
              {p.words.jump}
            </text>
          </g>
        )}
      </svg>
      <p className="lh-note">{p.words.levels}</p>
    </div>
  );
}
