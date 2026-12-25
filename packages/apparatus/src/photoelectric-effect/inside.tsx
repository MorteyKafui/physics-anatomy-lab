"use client";

/**
 * What cannot be seen: photons that arrive at the plate one at a time, and the electrons some of them
 * free, which cross to the collector or are turned back. Under it, what one photon's energy is spent
 * on. How each electron flies is given to it; it only draws them.
 */
import { useEffect, useRef } from "react";

import { inkFor, type Metal } from "./live";

export interface Flier {
  /** How long it is in the air, s on the screen, and how long before the next. */
  readonly time: number;
  readonly wait: number;
  /** Where it is, 0 at the plate to 1 at the collector, so many seconds after it leaves. */
  readonly at: (t: number) => number;
  readonly arrives: boolean;
}
export interface PhotoInsideProps {
  readonly wavelength: number;
  /** Photons that arrive in a second on the screen, and the electrons there are to draw. */
  readonly photons: number;
  readonly fliers: readonly Flier[];
  readonly plate: Metal;
  readonly collector: Metal;
  /** eV: a photon's, what it takes to get out, and what may be left. */
  readonly photon: number;
  readonly out: number;
  readonly left: number;
  readonly shown: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly reads: string;
  readonly words: {
    readonly title: string;
    readonly photon: string;
    readonly electron: string;
    readonly out: string;
    readonly left: string;
    readonly short: string;
    readonly collector: string;
    readonly plate: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
const [LEFT, RIGHT, TOP, FOOT] = [26, 194, 14, 118];
const MOST_PHOTONS = 14;
/** The scale of the bar of energy, eV across it. */
const ACROSS = 7;
const BAR = { x: 14, w: 192, y: 150, h: 13 };
/** A steady number from 0 to 1. */
const chance = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A photon drawn as a short wave, longer waves for longer light. */
const packet = (wavelength: number) => {
  const wave = wavelength / 46;
  return Array.from({ length: 45 }, (_, i) => {
    const s = (i / 44 - 0.5) * 30;
    const tall = 4 * Math.exp(-((s / 9) ** 2));
    return `${i ? "L" : "M"}${f1(s)} ${f1(tall * Math.sin((2 * Math.PI * s) / wave))}`;
  }).join("");
};

export function PhotoInside(p: PhotoInsideProps) {
  const host = useRef<SVGSVGElement>(null);
  const time = useRef(2.2);
  const { fliers, photons, shown, paused, still } = p;
  useEffect(() => {
    const el = host.current;
    if (!el || !shown) return;
    const paint = () => {
      const t = time.current;
      el.querySelectorAll<SVGElement>("[data-electron]").forEach((c, i) => {
        const f = fliers[i];
        if (!f) return;
        const whole = f.time + f.wait;
        const now = (t + chance(i, 5) * whole) % whole;
        const on = now < f.time;
        c.style.opacity = on ? "1" : "0";
        if (!on) return;
        // A new place on the plate each time it goes.
        const n = Math.floor((t + chance(i, 5) * whole) / whole);
        const y = TOP + 10 + (FOOT - TOP - 20) * chance(i + n * 31, 6);
        c.setAttribute("cx", String(f1(RIGHT - 3 - (RIGHT - LEFT - 6) * f.at(now))));
        c.setAttribute("cy", String(f1(y)));
      });
      el.querySelectorAll<SVGElement>("[data-photon]").forEach((g, i) => {
        const on = i < photons;
        g.style.display = on ? "" : "none";
        if (!on) return;
        const run = 1.6;
        const at = (t / run + chance(i, 7)) % 1;
        const n = Math.floor(t / run + chance(i, 7));
        const y = TOP + 10 + (FOOT - TOP - 20) * chance(i * 3 + n * 17, 8);
        // Down from the left onto the face of the plate, as the lamp on the bench shines.
        const [x, up] = [RIGHT - 4 - (1 - at) * 118, y - (1 - at) * 92];
        g.setAttribute("transform", `translate(${f1(x)} ${f1(up)}) rotate(38)`);
        g.style.opacity = String(f1(10 * Math.min(1, at * 5, (1 - at) * 9)) / 10);
      });
    };
    paint();
    if (paused || still) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last) time.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fliers, photons, shown, paused, still, p.wavelength]);
  const ink = inkFor(p.wavelength);
  const px = (ev: number) => (Math.min(ACROSS, ev) / ACROSS) * BAR.w;
  const enough = p.photon > p.out;
  return (
    <div className="pe-in">
      <span className="pe-in-title">
        {p.words.title}
        <span className="pe-in-reads">{p.reads}</span>
      </span>
      <svg ref={host} viewBox="0 0 220 186" role="img" aria-label={p.label}>
        <defs>
          <clipPath id="pe-gap">
            <rect x={LEFT - 6} y="0" width={RIGHT - LEFT + 8} height={FOOT + 6} />
          </clipPath>
        </defs>
        <rect className="pe-gap" x={LEFT} y={TOP} width={RIGHT - LEFT} height={FOOT - TOP} />
        <rect
          className="pe-metal"
          data-metal={p.collector}
          x={LEFT - 8}
          y={TOP}
          width="8"
          height={FOOT - TOP}
        />
        <rect
          className="pe-metal"
          data-metal={p.plate}
          x={RIGHT}
          y={TOP}
          width="10"
          height={FOOT - TOP}
        />
        <text x={LEFT - 8} y={FOOT + 11} data-start="">
          {p.words.collector}
        </text>
        <text x={RIGHT + 10} y={FOOT + 11} data-end="">
          {p.words.plate}
        </text>
        {shown && (
          <g clipPath="url(#pe-gap)">
            {Array.from({ length: MOST_PHOTONS }, (_, i) => (
              <g key={i} data-photon={i} style={{ display: "none" }}>
                <path className="pe-photon" style={{ stroke: ink }} d={packet(p.wavelength)} />
              </g>
            ))}
            {fliers.map((f, i) => (
              <circle
                key={i}
                className="pe-electron"
                data-electron={i}
                data-back={f.arrives ? undefined : ""}
                r="2.6"
              />
            ))}
          </g>
        )}
        <g>
          <text x={BAR.x} y={BAR.y - 5} data-start="">
            {p.words.photon}
          </text>
          <rect
            className="pe-bar"
            data-bar="out"
            x={BAR.x}
            y={BAR.y}
            width={f1(px(p.out))}
            height={BAR.h}
          />
          <rect
            data-bar="photon"
            x={BAR.x}
            y={BAR.y}
            width={f1(px(Math.min(p.photon, p.out)))}
            height={BAR.h}
            style={{ fill: ink }}
          />
          {enough && (
            <rect
              className="pe-bar"
              data-bar="left"
              x={f1(BAR.x + px(p.out))}
              y={BAR.y}
              width={f1(px(p.left))}
              height={BAR.h}
            />
          )}
          <text x={BAR.x} y={BAR.y + BAR.h + 12} data-start="">
            {enough ? p.words.out : p.words.short}
          </text>
          {enough && (
            <text x={BAR.x + BAR.w} y={BAR.y + BAR.h + 12} data-end="" data-hue="left">
              {p.words.left}
            </text>
          )}
        </g>
      </svg>
    </div>
  );
}
