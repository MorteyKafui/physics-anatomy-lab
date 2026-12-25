"use client";

/**
 * What cannot be seen: the nuclei themselves, and which of them have decayed. Each is as likely as any
 * other to be next. With more than there is room for, each dot stands for many.
 */
import { useEffect, useMemo, useRef } from "react";

export const MOST_DOTS = 400;
export interface NucleiProps {
  /** How many there were at first. */
  readonly nuclei: number;
  /** Which of them go first: another number, another order. */
  readonly seed: number;
  readonly shown: boolean;
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => { readonly left: number; readonly reads: string };
  readonly words: {
    readonly title: string;
    readonly each: string;
    readonly left: string;
    readonly gone: string;
  };
  readonly label: string;
}
const SIZE = 200;
export function Nuclei({ nuclei, seed, shown, hear, moment, words, label }: NucleiProps) {
  const host = useRef<HTMLDivElement>(null);
  const count = Math.min(MOST_DOTS, nuclei);
  const across = Math.ceil(Math.sqrt(count));
  const step = SIZE / across;
  /** The place of each dot in the order they go. */
  const turn = useMemo(() => {
    const at = Array.from({ length: count }, (_, i) => {
      const v = Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233) * 43758.5453;
      return [v - Math.floor(v), i] as const;
    }).sort((a, b) => a[0] - b[0]);
    const out = new Array<number>(count);
    at.forEach(([, i], n) => (out[i] = n));
    return out;
  }, [count, seed]);
  useEffect(() => {
    let was = -1;
    return hear(() => {
      const el = host.current;
      if (!el) return;
      const now = moment();
      const reads = el.querySelector("[data-reads]");
      if (reads && reads.textContent !== now.reads) reads.textContent = now.reads;
      const gone = Math.round((1 - now.left / nuclei) * count);
      if (gone === was) return;
      was = gone;
      el.querySelectorAll<SVGElement>("[data-nucleus]").forEach((c, i) => {
        const state = turn[i]! < gone ? "gone" : "left";
        if (c.dataset.nucleus !== state) c.dataset.nucleus = state;
      });
    });
  }, [hear, moment, nuclei, count, turn, shown]);
  return (
    <div className="rd-in" ref={host}>
      <span className="rd-in-title">
        {words.title}
        <span className="rd-in-reads" data-reads="" />
      </span>
      <svg viewBox={`-3 -3 ${SIZE + 6} ${SIZE + 6}`} role="img" aria-label={label}>
        {shown &&
          Array.from({ length: count }, (_, i) => (
            <circle
              key={i}
              className="rd-nucleus"
              data-nucleus="left"
              cx={((i % across) + 0.5) * step}
              cy={(Math.floor(i / across) + 0.5) * step}
              r={step * 0.4}
            />
          ))}
      </svg>
      <ul className="rd-key">
        <li data-nucleus="left">{words.left}</li>
        <li data-nucleus="gone">{words.gone}</li>
        {nuclei > MOST_DOTS && <li data-note="">{words.each}</li>}
      </ul>
    </div>
  );
}
