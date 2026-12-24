"use client";

import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { RunClock } from "./clock";
import { niceTicks } from "./logic";
import { Scrub } from "./track-read";
import type { Track } from "./types";

/** Points on a line across the whole window: enough for ten bounces to stay smooth. */
const POINTS = 400;
/** The set-ups recorded that are drawn behind, the newest ones. */
const BEHIND = 3;

/**
 * A graph against time, drawn as it happens (Simulation.run). When the pen reaches the right-hand
 * edge the paper moves on by a whole window. The lines are the model's, worked out once for each
 * window and uncovered by the clock, so nothing is worked out again sixty times a second.
 */
function Plot<S>({
  track,
  state,
  target,
  kept,
  clock,
  span,
  step,
  unit,
  timeLabel,
  w,
  h,
}: {
  track: Track<S>;
  state: S;
  /** A set-up whose line is given, to be matched (ADR 0071). */
  target?: S | undefined;
  kept: readonly S[];
  clock: RunClock;
  /** Seconds across the graph. */
  span: number;
  /** What an arrow key moves along it by, and what its times are in. */
  step: number;
  unit: string;
  timeLabel: string;
  w: number;
  h: number;
}) {
  const [page, setPage] = useState(0);
  const cover = useRef<SVGRectElement>(null);
  const pen = useRef<SVGPathElement>(null);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const clip = useId().replace(/:/g, "");

  const own = track.range(state);
  // Both lines on one axis, whichever reaches further.
  const given = target === undefined ? own : track.range(target);
  const [yMin, yMax] = [Math.min(own[0], given[0]), Math.max(own[1], given[1])];
  const ys = niceTicks(yMax, 4, yMin);
  // Room for the longest number on the axis: "−2000".
  const longest = Math.max(...ys.map((v) => `${v}`.length));
  const frame = {
    left: Math.max(w < 500 ? 44 : 58, 14 + 8 * longest),
    right: w - 20,
    top: 12,
    bottom: h - 40,
  };
  const wide = Math.max(1, frame.right - frame.left);
  const sx = (t: number) => frame.left + ((t - page * span) / span) * wide;
  const sy = (y: number) =>
    frame.bottom - ((y - yMin) / (yMax - yMin)) * (frame.bottom - frame.top);
  const latest = useRef({ track, state, page, span, sx, sy, frame });
  useLayoutEffect(() => {
    latest.current = { track, state, page, span, sx, sy, frame };
  });

  const { paths, behind, aim } = useMemo(() => {
    const draw = (s: S, at: (s: S, t: number) => number) => {
      let d = "";
      for (let i = 0; i <= POINTS; i++) {
        const t = (page + i / POINTS) * span;
        const y = at(s, t);
        // A line may start late, as a sound does that has yet to arrive; over, it has no more.
        if (!Number.isFinite(y)) {
          if (d) break;
          continue;
        }
        d += `${d ? "L" : "M"}${sx(t).toFixed(1)} ${sy(y).toFixed(1)}`;
      }
      return d;
    };
    return {
      paths: track.lines.map((l) => draw(state, l.at)),
      aim: target === undefined ? undefined : draw(target, track.lines[0].at),
      behind: kept.slice(-BEHIND).map((s) => draw(s, track.lines[0].at)),
    };
    // sx and sy follow from what is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, state, target, kept, page, span, w, h]);

  useEffect(
    () =>
      clock.hear(() => {
        const {
          track: g,
          state: s,
          page: shown,
          span: across,
          sx: x,
          sy: y,
          frame: f,
        } = latest.current;
        const now = clock.page(across);
        if (now !== shown) setPage(now);
        const at = x(clock.time);
        // Looking back leaves the line as far as it was drawn.
        const drawn = Math.min(f.right, x(clock.reached));
        cover.current?.setAttribute("width", Math.max(0, drawn - f.left).toFixed(1));
        pen.current?.setAttribute("d", `M${at.toFixed(1)} ${f.top}V${f.bottom}`);
        g.lines.forEach((l, i) => {
          const dot = dots.current[i];
          if (!dot) return;
          const place = y(l.at(s, clock.time));
          // Nothing to mark before a line starts, or while it is off the top.
          const seen = Number.isFinite(place) && place >= f.top - 6;
          dot.setAttribute("visibility", seen ? "visible" : "hidden");
          if (!seen) return;
          dot.setAttribute("cx", at.toFixed(1));
          dot.setAttribute("cy", place.toFixed(1));
        });
      }),
    [clock, paths],
  );

  const xs = niceTicks((page + 1) * span, w < 500 ? 5 : 10, page * span);
  // Between the names of the lines: closer on a narrow phone, so they keep clear of the axis's own.
  const apart = w >= 500 ? 104 : w >= 380 ? 72 : track.lines.length > 3 ? 50 : 58;
  return (
    <>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={track.label(state)}
        data-track={track.id}
      >
        <defs>
          <clipPath id={clip}>
            <rect ref={cover} x={frame.left} y={frame.top - 6} width="0" height={h} />
          </clipPath>
        </defs>
        <g className="grid">
          {xs.map((v) => (
            <path key={`x${v}`} d={`M${sx(v)} ${frame.top}V${frame.bottom}`} />
          ))}
          {ys.map((v) => (
            <path key={`y${v}`} d={`M${frame.left} ${sy(v)}H${frame.right}`} />
          ))}
        </g>
        <path className="axis" d={`M${frame.left} ${frame.top}V${frame.bottom}`} />
        {yMin <= 0 && <path className="axis" d={`M${frame.left} ${sy(0)}H${frame.right}`} />}
        {behind.map((d, i) => (
          <path key={i} className="was" d={d} />
        ))}
        {aim && <path className="aim" data-aim="" d={aim} />}
        <g clipPath={`url(#${clip})`}>
          {paths.map((d, i) => (
            <path key={i} className="line" data-sure="" data-line={i} d={d} />
          ))}
        </g>
        <path ref={pen} className="now-line" />
        {track.lines.map((l, i) => (
          <circle
            key={i}
            ref={(el) => void (dots.current[i] = el)}
            className="now"
            data-line={i}
            r="6"
          />
        ))}
        {xs.map((v) => (
          <text key={`tx${v}`} x={sx(v)} y={frame.bottom + 17} textAnchor="middle">
            {v}
          </text>
        ))}
        {ys.map((v) => (
          <text key={`ty${v}`} x={frame.left - 8} y={sy(v) + 4} textAnchor="end">
            {`${v}`.replace("-", "−")}
          </text>
        ))}
        <text className="name" x={frame.right} y={h - 7} textAnchor="end">
          {timeLabel}
        </text>
        <text className="name" data-y="" x={frame.left + 8} y={frame.top + 10}>
          {track.yLabel}
        </text>
        {track.lines.length > 1 &&
          track.lines.map((l, i) => (
            <text
              key={i}
              className="key"
              data-line={i}
              x={frame.right - 6 - (track.lines.length - 1 - i) * apart}
              y={frame.top + 10}
              textAnchor="end"
            >
              {l.name}
            </text>
          ))}
      </svg>
      <Scrub
        track={track}
        state={state}
        clock={clock}
        step={step}
        unit={unit}
        from={page * span}
        to={(page + 1) * span}
        left={frame.left}
        right={frame.right}
      />
    </>
  );
}

export const TrackPlot = memo(Plot) as typeof Plot;
