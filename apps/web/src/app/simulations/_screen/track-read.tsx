"use client";

import { t } from "@pa/i18n";
import { useEffect, useMemo, useRef } from "react";

import type { RunClock } from "./clock";
import type { Track } from "./types";

/** A value as short as it is worth reading: three figures, and nothing for next to nothing. */
export function readOff(v: number, range: readonly [number, number]): string {
  if (!Number.isFinite(v)) return "–";
  const least = (range[1] - range[0]) / 2000;
  const short = Math.abs(v) < least ? 0 : Number(v.toPrecision(3));
  return String(short).replace("-", "−");
}

/** What each line reads at a moment: "Moving 3.1, Stored 2.4". */
export const valuesAt = <S,>(track: Track<S>, s: S, time: number) =>
  track.lines.map((l) => ({ name: l.name, value: readOff(l.at(s, time), track.range(s)) }));

/**
 * The graph as something to take hold of: drag along it, or use the arrow keys, and the apparatus goes
 * to that moment, with what each line reads there. It lies over the plot, as wide as its axis.
 */
export function Scrub<S>({
  track,
  state,
  clock,
  step,
  unit,
  from,
  to,
  left,
  right,
}: {
  track: Track<S>;
  state: S;
  clock: RunClock;
  /** What an arrow key moves by; ten times it with Shift. */
  step: number;
  unit: string;
  /** The times at the plot's two edges, and where those edges are, px. */
  from: number;
  to: number;
  left: number;
  right: number;
}) {
  const slider = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const wide = Math.max(1, right - left);
  // The far edge is the next page's first moment, so it stops just short of it.
  const last = Math.min(clock.end, to - (to - from) * 1e-6);
  useEffect(
    () =>
      clock.hear(() => {
        const box = card.current;
        const bar = slider.current;
        if (!box || !bar) return;
        const still = clock.mode === "paused";
        box.hidden = !still;
        // While it runs there is a new moment sixty times a second: nobody could read that.
        if (clock.mode === "running") return;
        const values = valuesAt(track, state, clock.time);
        const when = `${clock.time.toFixed(2)} ${unit}`;
        bar.setAttribute("aria-valuenow", clock.time.toFixed(3));
        bar.setAttribute(
          "aria-valuetext",
          `${when}: ${values.map((v) => `${v.name} ${v.value}`).join(", ")}`,
        );
        if (!still) return;
        box.replaceChildren(
          ...[{ name: when, value: "" }, ...values].map(({ name, value }, i) => {
            const row = document.createElement("span");
            row.dataset.line = String(i - 1);
            row.textContent = value ? `${name} ${value}` : name;
            return row;
          }),
        );
        const at = ((clock.time - from) / (to - from)) * wide;
        // Beside the pen, on the side with the room.
        const flip = at > wide / 2;
        box.style.left = flip ? "" : `${(at + 12).toFixed(1)}px`;
        box.style.right = flip ? `${(wide - at + 12).toFixed(1)}px` : "";
      }),
    [clock, track, state, unit, from, to, wide],
  );
  const seek = (clientX: number) => {
    const b = slider.current!.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (clientX - b.left) / b.width));
    clock.seek(Math.min(last, from + share * (to - from)));
  };
  return (
    <div
      ref={slider}
      className="sim-scrub"
      style={{ left, width: wide }}
      role="slider"
      tabIndex={0}
      aria-label={t("sim.scrub")}
      aria-valuemin={0}
      aria-valuemax={Number(to.toFixed(3))}
      aria-valuenow={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        held.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        seek(e.clientX);
      }}
      onPointerMove={(e) => held.current && seek(e.clientX)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
      onKeyDown={(e) => {
        const by = step * (e.shiftKey ? 10 : 1);
        if (e.key === "ArrowRight" || e.key === "ArrowUp") clock.seek(clock.time + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") clock.seek(clock.time - by);
        else if (e.key === "Home") clock.seek(0);
        else if (e.key === "End") clock.seek(last);
        else return;
        e.preventDefault();
      }}
    >
      <div ref={card} className="sim-read" aria-hidden hidden />
    </div>
  );
}

/** The same quantities as bars, at this moment: they grow and shrink as it moves. */
export function TrackBars<S>({
  track,
  state,
  clock,
}: {
  track: Track<S>;
  state: S;
  clock: RunClock;
}) {
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  // What they add up to is one more bar.
  const bars = useMemo(
    () =>
      track.sum === undefined
        ? track.lines
        : [
            ...track.lines,
            {
              name: track.sum,
              at: (s: S, time: number) => track.lines.reduce((all, l) => all + l.at(s, time), 0),
            },
          ],
    [track],
  );
  const [lo, hi] = track.range(state);
  const min = Math.min(0, lo);
  const zero = ((0 - min) / (hi - min)) * 100;
  useEffect(
    () =>
      clock.hear(() =>
        bars.forEach((l, i) => {
          const row = rows.current[i];
          if (!row) return;
          const v = l.at(state, clock.time);
          const share = Number.isFinite(v) ? (v / (hi - min)) * 100 : 0;
          const bar = row.querySelector<HTMLElement>("i")!;
          bar.style.left = `${(zero + Math.min(0, share)).toFixed(2)}%`;
          bar.style.width = `${Math.abs(share).toFixed(2)}%`;
          row.querySelector("b")!.textContent = readOff(v, [min, hi]);
        }),
      ),
    [clock, bars, state, hi, min, zero],
  );
  return (
    <div className="sim-bars" role="img" aria-label={track.label(state)} data-bars={track.id}>
      <span className="name">{track.yLabel}</span>
      {bars.map((l, i) => (
        <div
          key={l.name}
          data-line={i}
          data-sum={i === track.lines.length ? "" : undefined}
          ref={(el) => void (rows.current[i] = el)}
        >
          <span>{l.name}</span>
          <span className="sim-bar">
            <i />
            <em style={{ left: `${zero}%` }} />
          </span>
          <b />
        </div>
      ))}
    </div>
  );
}
