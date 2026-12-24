"use client";

/**
 * The lens seen from the side, with its rays, and under it the screen seen straight on (ADR 0061's
 * second half of the stage). Light leaves each point of the letter in every direction; what goes
 * through the lens is bent to meet again. Heights are drawn larger than lengths, and the view says
 * by how much. Every ray and the picture come from @pa/physics.
 */
import { SPEED_OF_LIGHT } from "@pa/physics";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

import { CARD, LENS_WIDTH, LETTER, Picture, raysOf, type LensSetup, type Ray } from "./light";

/** Light is drawn crossing the bench at 10 cm a second. */
const DRAWN_SPEED = 0.1;
/** So many times slower than it is. */
export const SLOWED = SPEED_OF_LIGHT / DRAWN_SPEED;

export interface LensInsideWords {
  readonly side: string;
  readonly taller: (times: string) => string;
  readonly front: string;
  readonly focus: string;
  /** The same in one letter: "F". */
  readonly f: string;
  /** Twice as far: "2F". */
  readonly twice: string;
  readonly picture: string;
  /** Over a picture no screen can catch. */
  readonly unreal: string;
  /** The same where there is little room. */
  readonly unrealShort: string;
}

export interface LensInsideProps {
  readonly setup: LensSetup;
  /** Where the picture is, cm behind the lens; negative in front, undefined where there is none. */
  readonly image: number | undefined;
  readonly rays: boolean;
  /** The three rays drawn in exams, in place of the many that light really takes. */
  readonly drawn: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly words: LensInsideWords;
}

/** cm each side of the lens, and above and below the axis. */
const VIEW = { from: -43, to: 54, half: 5.4 };
const DASH = 14;

export function LensInside({
  setup: s,
  image,
  rays: many,
  drawn,
  paused,
  still,
  words,
}: LensInsideProps) {
  const box = useRef<HTMLDivElement>(null);
  const rays = many || drawn;
  const clip = useId();
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const pad = w < 380 ? 12 : 22;
  const base = h - 64; // the tray of tools lies over the foot of the view
  const top = 36;
  const sideH = rays ? Math.max(60, (base - top) * 0.46) : 0;
  const px = (w - 2 * pad) / (VIEW.to - VIEW.from);
  const py = sideH / (2 * VIEW.half);
  const x = (cm: number) => pad + (cm - VIEW.from) * px;
  const mid = top + sideH / 2;
  const y = (cm: number) => mid - cm * py;
  const f1 = (v: number) => v.toFixed(1);
  const seg = (a: number, b: number, c: number, d: number) =>
    `M${f1(x(a))} ${f1(y(b))}L${f1(x(c))} ${f1(y(d))}`;
  const all = rays ? raysOf(s, VIEW.to, drawn) : [];
  const { half } = LETTER;
  const tall = image === undefined ? 0 : (-image / s.object) * half;
  const shows = image !== undefined && image > VIEW.from && image < VIEW.to;
  const r = LENS_WIDTH / 2;
  const hollow = s.focalLength < 0;
  /** Where a ray that left the lens spreading is traced back to: the picture, or the near focus. */
  const back = (q: Ray, focus: boolean): [number, number] => {
    const to = Math.max(focus ? s.focalLength : image!, VIEW.from);
    return [to, q.lens + ((q.lens - tall * Math.sign(q.from)) * to) / -image!];
  };
  /** An arrow from the axis: which way up the letter, or its picture, is. */
  const arrow = (cm: number, height: number) => {
    const tip = Math.sign(height) * Math.min(5, Math.abs(height) * py * 0.4);
    return `${seg(cm, -height, cm, height)}M${f1(x(cm) - 4)} ${f1(y(height) + tip)}L${f1(x(cm))} ${f1(y(height))}L${f1(x(cm) + 4)} ${f1(y(height) + tip)}`;
  };

  const frontTop = rays ? top + sideH + 30 : top;
  const size = Math.max(40, Math.min(base - frontTop - 8, ((w - 2 * pad) * CARD.half) / CARD.wide));
  const wide = (size * CARD.wide) / CARD.half;
  return (
    <div
      ref={box}
      className="le-in"
      data-paused={paused || undefined}
      data-still={still || undefined}
      style={
        { "--le-round": `${(DASH / (px * DRAWN_SPEED * 100) || 1).toFixed(3)}s` } as CSSProperties
      }
    >
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          {rays && (
            <g data-side>
              <text className="le-in-title" x={pad} y={24}>
                {words.side}
              </text>
              {w >= 380 && (
                <text className="le-in-note" x={w - pad} y={24} textAnchor="end">
                  {words.taller((py / px).toFixed(1))}
                </text>
              )}
              {/* The drawn rays may cross the lens's plane beyond the glass. */}
              {drawn && <path className="le-plane" d={seg(0, -VIEW.half, 0, VIEW.half)} />}
              <path className="le-axis" d={seg(VIEW.from, 0, VIEW.to, 0)} />
              <clipPath id={clip}>
                <rect x={0} y={top - 4} width={w} height={sideH + 8} />
              </clipPath>
              <g clipPath={`url(#${clip})`}>
                {all.map((q, i) => (
                  <g key={i} className="le-ray" data-foot={q.from < 0 || undefined}>
                    <path d={seg(-s.object, q.from, 0, q.lens)} />
                    {!q.stopped && <path d={seg(0, q.lens, q.end, q.lands)} />}
                    {/* Spreading light seems to come from behind the lamp: traced back, dotted. A
                      diverging lens's level ray is traced to the focus it seems to leave. */}
                    {!q.stopped && image !== undefined && image < 0 && (
                      <path
                        className="le-back"
                        d={seg(0, q.lens, ...back(q, drawn && hollow && i === 0))}
                      />
                    )}
                    {/* And its last one was heading for the focus on the far side. */}
                    {drawn && hollow && i === 2 && (
                      <path className="le-back" d={seg(0, q.lens, -s.focalLength, 0)} />
                    )}
                  </g>
                ))}
              </g>
              {[-2, -1, 1, 2]
                .map((n) => n * s.focalLength)
                .map((f) => (
                  <g key={f}>
                    <circle className="le-focus" cx={x(f)} cy={mid} r={3} />
                    <text className="le-over" x={x(f)} y={mid + 17} textAnchor="middle">
                      {Math.abs(f) !== Math.abs(s.focalLength)
                        ? words.twice
                        : // Beside 2F there may be room for the letter only.
                          Math.abs(s.focalLength) * px < 44
                          ? words.f
                          : words.focus}
                    </text>
                  </g>
                ))}
              <path
                className="le-glass"
                d={
                  hollow
                    ? `M${f1(x(0) - 6)} ${f1(y(r))}H${f1(x(0) + 6)}Q${f1(x(0) - 3)} ${f1(mid)} ${f1(x(0) + 6)} ${f1(y(-r))}H${f1(x(0) - 6)}Q${f1(x(0) + 3)} ${f1(mid)} ${f1(x(0) - 6)} ${f1(y(r))}Z`
                    : `M${f1(x(0))} ${f1(y(r))}Q${f1(x(0) + 11)} ${f1(mid)} ${f1(x(0))} ${f1(y(-r))}Q${f1(x(0) - 11)} ${f1(mid)} ${f1(x(0))} ${f1(y(r))}Z`
                }
              />
              {s.opening < LENS_WIDTH && (
                <path
                  className="le-block"
                  d={seg(0, r + 0.6, 0, s.opening / 2) + seg(0, -s.opening / 2, 0, -r - 0.6)}
                />
              )}
              {s.half && <path className="le-block" data-card="" d={seg(0, r + 0.9, 0, 0)} />}
              <path className="le-thing" d={arrow(-s.object, half)} />
              {shows && (
                <>
                  <path
                    className="le-image"
                    data-unreal={image < 0 || undefined}
                    d={arrow(image, tall)}
                  />
                  {Math.abs(image - s.screen) * px > 34 && (
                    <text
                      // A picture on the slide's side is named over the rays, and before the lens.
                      x={
                        image < 0
                          ? Math.min(x(image) + 48, x(0) - 8)
                          : Math.min(w - pad - 26, x(image))
                      }
                      y={
                        y(
                          Math.min(
                            VIEW.half - 0.3,
                            Math.max(image < 0 ? 2.5 : 0, Math.abs(tall)) + 0.35,
                          ),
                        ) - 3
                      }
                      textAnchor={image < 0 ? "end" : "middle"}
                    >
                      {image > 0 ? words.picture : w < 380 ? words.unrealShort : words.unreal}
                    </text>
                  )}
                </>
              )}
              <path className="le-screen" d={seg(s.screen, CARD.half, s.screen, -CARD.half)} />
            </g>
          )}
          <text className="le-in-title" x={pad} y={rays ? frontTop - 8 : 24}>
            {words.front}
          </text>
          <svg
            x={(w - wide) / 2}
            y={frontTop}
            width={wide}
            height={size}
            viewBox={`${-CARD.wide} ${-CARD.half} ${2 * CARD.wide} ${2 * CARD.half}`}
          >
            <Picture setup={s} />
            <rect
              className="le-edge"
              x={-CARD.wide}
              y={-CARD.half}
              width={2 * CARD.wide}
              height={2 * CARD.half}
            />
          </svg>
        </svg>
      )}
    </div>
  );
}
