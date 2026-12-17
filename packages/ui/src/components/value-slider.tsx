"use client";

/**
 * A range slider with an always-visible value label that stays inside its container while its
 * arrow stays on the thumb. Adapted from the Edge-aware tooltip study,
 * https://microinteractions.dev/edge-aware-tooltip/: the native range input is the control; the
 * rail, fill, label and arrow follow it 1:1 with no transition (0ms), positioned by CSS from one
 * `--value` from 0 to 1, with anchor positioning where the browser has it and a clamp where it
 * does not. Square corners and our tokens (design/README.md) in place of the study's rounded
 * shapes; the timing, sizes and accessibility are the study's.
 */
import { useLayoutEffect, useRef } from "react";

export interface ValueSliderProps {
  /** The slider's name, shown in the label and given to screen readers. */
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** The value as shown and read: "50%". */
  format: (value: number) => string;
  /** The widest value it can show, which holds the label's width: "100%". */
  widest: string;
  onChange: (value: number) => void;
}

export function ValueSlider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  format,
  widest,
  onChange,
}: ValueSliderProps) {
  const field = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const share = max > min ? (value - min) / (max - min) : 0;

  // The fallback's clamp needs the label's width; anchor positioning needs nothing.
  useLayoutEffect(() => {
    const host = field.current;
    const box = tip.current;
    if (!host || !box) return;
    const ro = new ResizeObserver(() => host.style.setProperty("--tip-w", `${box.offsetWidth}px`));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const shown = format(value);
  return (
    <div
      ref={field}
      className="pa-value-slider"
      style={{ ["--value" as string]: String(Math.min(1, Math.max(0, share))) }}
    >
      <div className="pa-vs-rail" aria-hidden="true">
        <span className="pa-vs-fill" />
        <span className="pa-vs-anchor" />
      </div>
      <span className="pa-vs-tip" aria-hidden="true" ref={tip}>
        <span className="pa-vs-name">{label}</span>
        <span className="pa-vs-number">
          <span>{shown}</span>
          <span className="pa-vs-widest">{widest}</span>
        </span>
      </span>
      <span className="pa-vs-arrow" aria-hidden="true" />
      <input
        className="pa-vs-input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
    </div>
  );
}
