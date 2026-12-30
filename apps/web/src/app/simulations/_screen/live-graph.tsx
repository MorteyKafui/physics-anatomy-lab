"use client";

import { t } from "@pa/i18n";
import { memo, useEffect, useId, useRef, useState } from "react";

import type { RunClock } from "./clock";
import { niceTicks } from "./logic";
import { TrackPlot } from "./track-plot";
import { TrackBars } from "./track-read";
import { spanOf, topOf, type Graph, type Run } from "./types";

/** The graph's own size on the page until it is measured. */
const FIRST = { w: 900, h: 190 };

/**
 * The graph under the stage, always on screen (sims.html): the model's line, faint until the
 * visitor records a point on it, the points they recorded, and the red point where the apparatus
 * is now, which follows every change. Where a simulation has two graphs, a switch chooses.
 */
function Panel<S>({
  graphs,
  run,
  clock,
  state,
  target,
  first,
  only,
  kept,
  readout,
  onClear,
}: {
  graphs: readonly [Graph<S>, ...Graph<S>[]];
  /** Its graphs against time come first. */
  run: Run<S> | undefined;
  clock: RunClock;
  state: S;
  /** A set-up whose line is given, on the graph that opens first. */
  target?: S | undefined;
  first?: string | undefined;
  /** One of the run's graphs alone, by its id: the others would give a puzzle's answer away. */
  only: string | undefined;
  /** The set-ups recorded, oldest first. */
  kept: readonly S[];
  readout: string;
  onClear: () => void;
}) {
  const [which, setWhich] = useState(first ?? only ?? (run?.tracks[0] ?? graphs[0]).id);
  const track = run?.tracks.find((x) => x.id === which);
  const offered = graphs.filter((x) => x.when?.(state) ?? true);
  const tabs = only ? [] : [...(run?.tracks ?? []), ...offered];
  const g = offered.find((x) => x.id === which) ?? graphs[0];
  const [bars, setBars] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState(FIRST);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => {
      if (el.clientWidth) setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const { xMin = 0, xMax } = g;
  const yMax = topOf(g, state);
  const yMin = g.yMin?.(state) ?? 0;
  const frame = { left: w < 500 ? 44 : 58, right: w - 20, top: 12, bottom: h - 40 };
  const sx = (x: number) => frame.left + ((x - xMin) / (xMax - xMin)) * (frame.right - frame.left);
  const sy = (y: number) =>
    frame.bottom - ((y - yMin) / (yMax - yMin)) * (frame.bottom - frame.top);
  const xs = niceTicks(xMax, g.xTicks ?? (w < 500 ? 5 : 9), xMin);
  const ys = niceTicks(yMax, 3, yMin);
  const clip = useId().replace(/:/g, "");
  const line = g
    .line(state)
    .map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`)
    .join("");
  const [px, py] = g.point(state);
  const on = ([x, y]: readonly [number, number]) =>
    x >= xMin && x <= xMax && y >= yMin && y <= yMax;
  const curve = g.curve(state);
  const points = kept.map((s) => ({ at: g.point(s), here: g.curve(s) === curve }));
  const sure = points.some((p) => p.here);
  const others = points.some((p) => !p.here);
  return (
    <section className="sim-graph" data-tour="graph" aria-label={t("sim.graph")}>
      <div className="sim-graph-head">
        <b>{(track ?? g).title}</b>
        {tabs.length > 1 && (
          <span className="sim-seg" role="group" aria-label={t("sim.graph.which")}>
            {tabs.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={x.id === (track ?? g).id}
                onClick={() => setWhich(x.id)}
              >
                {x.name}
              </button>
            ))}
          </span>
        )}
        {track?.bars && (
          <span className="sim-seg" role="group" aria-label={t("sim.bars")} data-as="">
            {[false, true].map((b) => (
              <button
                key={String(b)}
                type="button"
                aria-pressed={bars === b}
                onClick={() => setBars(b)}
              >
                {t(b ? "sim.bars.now" : "sim.bars.time")}
              </button>
            ))}
          </span>
        )}
        <span className="sim-graph-note">
          {track
            ? t(kept.length ? "sim.graph.behind" : "sim.graph.emptyRun")
            : others
              ? t("sim.graph.others")
              : sure
                ? g.caption(state)
                : t("sim.graph.empty")}
        </span>
        <span className="sim-graph-read">
          <span data-readout="">{readout}</span>
          {/* It keeps its place before there is anything to clear, so the reading beside it stays put. */}
          <button
            type="button"
            className="sim-link"
            style={kept.length ? undefined : { visibility: "hidden" }}
            onClick={onClear}
          >
            {t("sim.graph.clear")}
          </button>
        </span>
      </div>
      <div ref={box} className="sim-graph-plot">
        {track?.bars && bars ? (
          <TrackBars track={track} state={state} clock={clock} />
        ) : track && run ? (
          <TrackPlot
            track={track}
            state={state}
            target={track.id === first ? target : undefined}
            kept={kept}
            clock={clock}
            span={Math.max(spanOf(run, state), target === undefined ? 0 : spanOf(run, target))}
            step={run.step}
            unit={run.time?.unit ?? "s"}
            timeLabel={run.time?.axis ?? t("sim.graph.time")}
            w={w}
            h={h}
          />
        ) : (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={
              kept.length
                ? `${g.label(state)}. ${t("sim.graph.kept", { n: kept.length })}`
                : g.label(state)
            }
            data-kept={kept.length}
          >
            <defs>
              <clipPath id={clip}>
                <rect
                  x={frame.left}
                  y={frame.top - 4}
                  width={Math.max(0, frame.right - frame.left)}
                  height={Math.max(0, frame.bottom - frame.top + 4)}
                />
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
            <path
              className="axis"
              d={`M${frame.left} ${frame.top}V${frame.bottom}H${frame.right}`}
            />
            <path
              className="line"
              data-sure={sure ? "" : undefined}
              d={line}
              clipPath={`url(#${clip})`}
            />
            {points.map(
              ({ at, here }, i) =>
                on(at) && (
                  <circle
                    key={i}
                    className="kept"
                    data-here={here ? "" : undefined}
                    cx={sx(at[0])}
                    cy={sy(at[1])}
                    r="5"
                  />
                ),
            )}
            {on([px, py]) && (
              <>
                <path className="now-line" d={`M${sx(px)} ${frame.top}V${frame.bottom}`} />
                <circle className="now" cx={sx(px)} cy={sy(py)} r="7" />
              </>
            )}
            {xs.map((v) => (
              <text key={`tx${v}`} x={sx(v)} y={frame.bottom + 17} textAnchor="middle">
                {v}
              </text>
            ))}
            {ys.map((v) => (
              <text key={`ty${v}`} x={frame.left - 8} y={sy(v) + 4} textAnchor="end">
                {v}
              </text>
            ))}
            <text className="name" x={frame.right} y={h - 7} textAnchor="end">
              {g.xLabel}
            </text>
            <text className="name" x={frame.left + 8} y={frame.top + 10}>
              {g.yLabel}
            </text>
          </svg>
        )}
      </div>
    </section>
  );
}

/** Redrawn when the apparatus or the recorded points change, not at every change round it. */
export const LiveGraph = memo(Panel) as typeof Panel;
