"use client";

/**
 * The laser's screen seen straight on, magnified, as it looks with the lights off (ADR 0061's second
 * half of the stage): the real stripes are a couple of millimetres apart. The light meter's probe
 * slides along it, and "Waves meeting" shows the light from neighbouring slits arriving there: in
 * step it is bright, half a wave out it is dark. Every value comes from @pa/physics.
 */
import { pathDifference, singleSlitIntensity } from "@pa/physics";
import { useEffect, useRef, useState } from "react";

import { brightness, inkOf, slitsOf, strip, type Light } from "./light";
import { drawnFrequency } from "./live";

export interface ScreenInsideWords {
  /** In full, and where there is little room. */
  readonly title: readonly [string, string];
  readonly mm: readonly [string, string];
  /** The probe's slider, and its value in words: place in mm, brightness in percent. */
  readonly probe: string;
  readonly probeValue: (y: string, percent: string) => string;
  readonly one: string;
  readonly next: string;
  readonly sum: string;
  /** "One path is 1.50 wavelengths longer". */
  readonly path: (waves: string, short: boolean) => string;
  readonly alone: string;
}

export interface ScreenInsideProps {
  readonly light: Light;
  readonly probe: number;
  /** How far the view and the probe reach each side of the middle, m, and the probe's step. */
  readonly half: number;
  readonly step: number;
  readonly waves: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly onProbe: (metres: number) => void;
  readonly words: ScreenInsideWords;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Waves shown side by side, and points on each. */
const SHOWN = 4;
const POINTS = 96;

export function ScreenInside(props: ScreenInsideProps) {
  const { light: l, probe, half, step, waves, words, onProbe } = props;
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
  const short = slim ? 1 : 0;
  const pad = slim ? 14 : 26;
  const top = 44;
  const foot = 62; // the scale and the probe's grip
  const base = h - 64; // the tray of tools lies over the foot of the view
  const stripH = waves ? clamp(base * 0.25, 40, 130) : clamp(base - top - foot, 60, 260);
  const x = (y: number) => pad + ((y + half) / (2 * half)) * (w - 2 * pad);
  const level = brightness(l, probe);
  const mm = probe * 1e3;
  const apart =
    l.count > 1 ? Math.abs(pathDifference(probe, l.distance, l.spacing)) / l.wavelength : 0;
  const picture = w > 0 ? strip(l, half, 600) : "";

  // The waves, moving: each frame writes the three lines straight into the drawing.
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const rowTop = top + stripH + foot + 8;
  const rowH = Math.max(16, (base - rowTop - 30) / 3);
  const latest = useRef({ l, probe, apart, w, rowTop, rowH, pad, slim });
  latest.current = { l, probe, apart, w, rowTop, rowH, pad, slim };
  const clock = useRef(0.13);
  useEffect(() => {
    if (!waves || !w) return;
    let frame = 0;
    let last = 0;
    const paint = () => {
      const s = latest.current;
      const [x0, x1] = [s.slim ? s.pad : 118, s.w - s.pad];
      // Each slit's own light at the probe, as an amplitude; the sum is shared among the slits.
      const each = s.l.on
        ? Math.sqrt(singleSlitIntensity(slitsOf(s.l), s.probe / Math.hypot(s.probe, s.l.distance)))
        : 0;
      const t = 2 * Math.PI * drawnFrequency(s.l.wavelength) * clock.current;
      const wave = (row: number, value: (phase: number) => number) => {
        // Where there is little room the name stands over its wave, not beside it.
        const mid = s.rowTop + s.rowH * (row + (s.slim ? 0.68 : 0.5));
        let d = "";
        for (let i = 0; i <= POINTS; i++) {
          const v = value((2 * Math.PI * SHOWN * i) / POINTS - t);
          d += `${i ? "L" : "M"}${(x0 + ((x1 - x0) * i) / POINTS).toFixed(1)} ${(mid - v * s.rowH * (s.slim ? 0.26 : 0.4)).toFixed(1)}`;
        }
        lines.current[row]?.setAttribute("d", d);
      };
      const late = 2 * Math.PI * s.apart;
      wave(0, (a) => each * Math.sin(a));
      wave(1, (a) => (s.l.count > 1 ? each * Math.sin(a - late) : 0));
      wave(2, (a) => {
        let sum = 0;
        for (let n = 0; n < s.l.count; n++) sum += Math.sin(a - n * late);
        return (each * sum) / s.l.count;
      });
    };
    const tick = (now: number) => {
      if (last) clock.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    paint();
    if (!props.paused && !props.still) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [waves, w, h, l, probe, props.paused, props.still]);

  const set = (metres: number) => onProbe(Math.round(clamp(metres, -half, half) / step) * step);
  const follow = (clientX: number) => {
    const left = box.current?.getBoundingClientRect().left ?? 0;
    set(((clientX - left - pad) / (w - 2 * pad)) * 2 * half - half);
  };
  const ticks = Array.from({ length: Math.round(half * 2e3) + 1 }, (_, i) => i - half * 1e3);
  const scale = top + stripH;
  return (
    <div
      ref={box}
      className="ls-in"
      style={{ "--ls-light": inkOf(l.wavelength) } as React.CSSProperties}
      onPointerDown={(e) => {
        if (
          e.button !== 0 ||
          e.clientY - e.currentTarget.getBoundingClientRect().top > scale + foot
        )
          return;
        e.currentTarget.setPointerCapture(e.pointerId);
        follow(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e.clientX);
      }}
    >
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <text className="ls-in-title" x={pad} y={26}>
            {words.title[short]}
          </text>
          <rect className="ls-in-dark" x={pad} y={top} width={w - 2 * pad} height={stripH} />
          {picture && (
            <image
              href={picture}
              x={pad}
              y={top}
              width={w - 2 * pad}
              height={stripH}
              preserveAspectRatio="none"
            />
          )}
          <path
            className="ls-in-ticks"
            d={ticks
              .map((m) => `M${x(m / 1e3).toFixed(1)} ${scale}v${m % 5 === 0 ? 10 : 5}`)
              .join("")}
          />
          {ticks
            .filter((m) => m % 5 === 0)
            .map((m) => (
              <text key={m} className="ls-in-number" x={x(m / 1e3)} y={scale + 24}>
                {`${m}`.replace("-", "−")}
              </text>
            ))}
          <text className="ls-in-unit" x={w - pad} y={scale + 42}>
            {words.mm[short]}
          </text>
          <path className="ls-in-probe" d={`M${x(probe).toFixed(1)} ${top - 6}V${scale + 34}`} />
          {waves && (
            <>
              {[words.one, words.next, words.sum].map((word, row) =>
                row > 0 && l.count === 1 ? null : (
                  <g key={word} data-row={row}>
                    <text
                      className="ls-in-row"
                      x={pad}
                      y={rowTop + rowH * (row + (slim ? 0.28 : 0.5)) + 4}
                    >
                      {word}
                    </text>
                    <path
                      ref={(el) => void (lines.current[row] = el)}
                      className="ls-in-wave"
                      data-sum={row === 2 ? "" : undefined}
                    />
                  </g>
                ),
              )}
              <text className="ls-in-path" x={pad} y={base - 8} data-path>
                {l.count === 1 ? words.alone : words.path(apart.toFixed(2), slim)}
              </text>
            </>
          )}
        </svg>
      )}
      <div
        className="ls-in-grip"
        role="slider"
        tabIndex={0}
        aria-label={words.probe}
        aria-valuemin={-half * 1e3}
        aria-valuemax={half * 1e3}
        aria-valuenow={Number(mm.toFixed(1))}
        aria-valuetext={words.probeValue(mm.toFixed(1), (level * 100).toFixed(0))}
        style={{ left: x(probe), top: scale + 32 }}
        onKeyDown={(e) => {
          const by = step * (e.shiftKey ? 10 : 1);
          if (e.key === "ArrowRight" || e.key === "ArrowUp") set(probe + by);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(probe - by);
          else if (e.key === "Home") set(-half);
          else if (e.key === "End") set(half);
          else return;
          e.preventDefault();
        }}
      >
        <span>{(level * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}
