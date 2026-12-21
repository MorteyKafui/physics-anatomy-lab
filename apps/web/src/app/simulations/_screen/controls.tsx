"use client";

import { t } from "@pa/i18n";
import { useId, useState } from "react";

import { niceTicks, nudge, readTyped, shown } from "./logic";
import type { ChoiceControl, Graph, NumberControl } from "./types";

/**
 * A number the visitor changes four ways: the slider (arrow keys move by the small step, Shift
 * with an arrow by the large one), the − and + buttons (small step), the −1 and +1 buttons
 * (large step), and a typed value. Every value snaps to the slider's step.
 */
export function NumberField<S>({
  control,
  state,
  onChange,
  walk = false,
}: {
  control: NumberControl<S>;
  state: S;
  onChange: (next: S) => void;
  /**
   * On "Where the model breaks": no large step's buttons (Shift with an arrow key still takes it),
   * and the small step's have names of their own, apart from the bench's controls.
   */
  walk?: boolean;
}) {
  const id = useId();
  const { spec, unit, unitName, label } = control;
  const value = control.get(state);
  // What the visitor is typing, until they press Enter or leave the box; else the value.
  const [draft, setDraft] = useState<string | null>(null);
  const typed = draft ?? shown(value, spec);
  const commit = () => {
    const next = draft === null ? undefined : readTyped(draft, spec);
    setDraft(null);
    if (next !== undefined) go(next);
  };
  const go = (next: number) => onChange(control.set(state, next));
  // The large step's buttons show their step ("−1", "+5"), so what they say is what they do.
  const steps: [number, string][] = [[-spec.fine, "−"]];
  const ups: [number, string][] = [[spec.fine, "+"]];
  if (!walk) {
    steps.unshift([-spec.coarse, `−${spec.coarse}`]);
    ups.push([spec.coarse, `+${spec.coarse}`]);
  }
  const stepName = (delta: number) => {
    if (walk) return delta < 0 ? "sim.walk.less" : "sim.walk.more";
    return delta < 0 ? "sim.less" : "sim.more";
  };
  const stepButton = ([delta, text]: [number, string]) => (
    <button
      key={text}
      type="button"
      className="sim-step"
      aria-label={t(stepName(delta), {
        step: String(Math.abs(delta)),
        unit,
      })}
      onClick={() => go(nudge(value, delta, spec))}
    >
      {text}
    </button>
  );
  return (
    <div className="sim-ctl" data-control={control.id}>
      <div className="sim-lab">
        <label htmlFor={`${id}-range`}>{label}</label>
        <output htmlFor={`${id}-range ${id}-num`}>
          {shown(value, spec)} {unit}
        </output>
      </div>
      <div className="sim-row">
        {steps.map(stepButton)}
        <input
          id={`${id}-range`}
          type="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={value}
          aria-valuetext={`${shown(value, spec)} ${unitName}`}
          onChange={(e) => go(Number(e.currentTarget.value))}
          onKeyDown={(e) => {
            if (!e.shiftKey) return;
            const up = e.key === "ArrowRight" || e.key === "ArrowUp";
            const down = e.key === "ArrowLeft" || e.key === "ArrowDown";
            if (!up && !down) return;
            e.preventDefault();
            go(nudge(value, up ? spec.coarse : -spec.coarse, spec));
          }}
        />
        {ups.map(stepButton)}
        <input
          id={`${id}-num`}
          className="sim-num"
          inputMode="decimal"
          autoComplete="off"
          aria-label={t("sim.typed", { label, unit: unitName })}
          value={typed}
          onChange={(e) => setDraft(e.currentTarget.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const delta = (e.shiftKey ? spec.coarse : spec.fine) * (e.key === "ArrowUp" ? 1 : -1);
              go(nudge(value, delta, spec));
            }
          }}
        />
      </div>
    </div>
  );
}

/** One of a few choices, as pressed buttons (the board's wire and fork rows). */
export function ChoiceField<S>({
  control,
  state,
  onChange,
  children,
}: {
  control: ChoiceControl<S>;
  state: S;
  onChange: (next: S) => void;
  children?: React.ReactNode;
}) {
  const id = useId();
  const value = control.get(state);
  return (
    <div className="sim-ctl" data-control={control.id}>
      <div className="sim-lab">
        <span id={id}>{control.label}</span>
      </div>
      <div className="sim-row" role="group" aria-labelledby={id}>
        {control.options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="sim-btn"
            aria-pressed={o.value === value}
            onClick={() => onChange(control.set(state, o.value))}
          >
            {o.label}
          </button>
        ))}
        {control.unit ? <span className="sim-muted">{control.unit}</span> : null}
      </div>
      {control.note ? <span className="sim-muted">{control.note(state)}</span> : null}
      {children}
    </div>
  );
}

/** Where a data point falls in the graph's drawing. */
const FRAME = { left: 50, right: 490, top: 20, bottom: 190 };

/** The live graph: a line and the point where the apparatus is now, redrawn on every change. */
export function LiveGraph({ graph }: { graph: Graph }) {
  const sx = (x: number) => FRAME.left + (x / graph.xMax) * (FRAME.right - FRAME.left);
  const sy = (y: number) => FRAME.bottom - (y / graph.yMax) * (FRAME.bottom - FRAME.top);
  const xs = niceTicks(graph.xMax, 5).filter((v) => v <= graph.xMax);
  const ys = niceTicks(graph.yMax, 4).filter((v) => v <= graph.yMax);
  const clipId = useId().replace(/:/g, "");
  const line = graph.line
    .map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`)
    .join("");
  const [px, py] = graph.point;
  const inside = px >= 0 && px <= graph.xMax && py >= 0 && py <= graph.yMax;
  return (
    <div className="sim-graph" data-tour="graph">
      <div className="sim-graph-head">
        <span className="sim-muted">{t("sim.graph")}</span>
        <span>{graph.title}</span>
      </div>
      <svg viewBox="0 0 520 220" role="img" aria-label={graph.label}>
        <defs>
          <clipPath id={clipId}>
            <rect
              x={FRAME.left}
              y={FRAME.top - 6}
              width={FRAME.right - FRAME.left + 6}
              height={FRAME.bottom - FRAME.top + 6}
            />
          </clipPath>
        </defs>
        <g className="grid">
          {xs.map((v) => (
            <line key={`x${v}`} x1={sx(v)} x2={sx(v)} y1={FRAME.top} y2={FRAME.bottom} />
          ))}
          {ys.map((v) => (
            <line key={`y${v}`} x1={FRAME.left} x2={FRAME.right} y1={sy(v)} y2={sy(v)} />
          ))}
        </g>
        <path
          className="axis"
          d={`M${FRAME.left} ${FRAME.bottom}H${FRAME.right + 5}M${FRAME.left} ${FRAME.bottom}V${FRAME.top - 5}`}
        />
        <path className="line" d={line} clipPath={`url(#${clipId})`} />
        {inside ? <circle className="now" cx={sx(px)} cy={sy(py)} r={5} /> : null}
        {xs.map((v) => (
          <text key={`tx${v}`} x={sx(v)} y={206} textAnchor="middle">
            {v}
          </text>
        ))}
        {ys.map((v) => (
          <text key={`ty${v}`} x={44} y={sy(v) + 4} textAnchor="end">
            {v}
          </text>
        ))}
        <text x={FRAME.right + 5} y={218} textAnchor="end">
          {graph.xLabel}
        </text>
        <text x={FRAME.left + 6} y={14}>
          {graph.yLabel}
        </text>
      </svg>
      <span className="sim-muted">{graph.caption}</span>
    </div>
  );
}
