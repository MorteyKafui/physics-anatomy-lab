"use client";

import { t } from "@pa/i18n";
import { useId, useState, type ReactNode } from "react";

import { nudge, readTyped, shown } from "./logic";
import type { Cases, ChoiceControl, Happens, NumberControl } from "./types";

/**
 * A number the visitor changes four ways, as in the lab: typed into its box, the small and large
 * step buttons, the arrow keys (Shift for the large step), and a slider to sweep the range. Every
 * value snaps to the control's step.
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
  const { spec, unit, unitName, label, presets, note } = control;
  const value = control.get(state);
  // What the visitor is typing, until they press Enter or leave the box; else the value.
  const [draft, setDraft] = useState<string | null>(null);
  const typed = draft ?? shown(value, spec);
  const go = (next: number) => onChange(control.set(state, next));
  const commit = () => {
    const next = draft === null ? undefined : readTyped(draft, spec);
    setDraft(null);
    if (next !== undefined) go(next);
  };
  const stepName = (delta: number) => {
    if (walk) return delta < 0 ? "sim.walk.less" : "sim.walk.more";
    return delta < 0 ? "sim.less" : "sim.more";
  };
  // One button each way in a walk, and for what is counted one at a time, such as lamps.
  const one = walk || spec.coarse === spec.fine;
  const stepButton = (delta: number) => (
    <button
      key={delta}
      type="button"
      className="sim-step"
      aria-label={t(stepName(delta), { step: String(Math.abs(delta)), unit })}
      onClick={() => go(nudge(value, delta, spec))}
    >
      {delta < 0 ? "−" : "+"}
      {Math.abs(delta)}
    </button>
  );
  return (
    <div className="sim-ctl" data-control={control.id}>
      <label className="sim-lab" htmlFor={`${id}-range`}>
        {label}
      </label>
      <div className="sim-row">
        {(one ? [-spec.fine] : [-spec.coarse, -spec.fine]).map(stepButton)}
        <span className="sim-box">
          <input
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
                const delta =
                  (e.shiftKey ? spec.coarse : spec.fine) * (e.key === "ArrowUp" ? 1 : -1);
                setDraft(null);
                go(nudge(value, delta, spec));
              }
            }}
          />
          <span>{unit}</span>
        </span>
        {(one ? [spec.fine] : [spec.fine, spec.coarse]).map(stepButton)}
      </div>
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
      {presets && (
        <div className="sim-chips" role="group" aria-label={presets.label}>
          {presets.values.map((v) => (
            <button key={v} type="button" aria-pressed={v === value} onClick={() => go(v)}>
              {v}
            </button>
          ))}
        </div>
      )}
      {note && <span className="sim-muted">{note(state)}</span>}
    </div>
  );
}

/** Unicode's small letters are too small to read in a formula, so they are set as subscripts. */
const LOWERED: Readonly<Record<string, string>> = {
  ₛ: "s",
  ₒ: "o",
  ₘ: "m",
  ₙ: "n",
  ₓ: "x",
  // Unicode has no small y, only this gamma.
  ᵧ: "y",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
};
const lowered = (formula: string): ReactNode[] =>
  formula.split(/([ₛₒₘₙₓᵧ₁₂₃₄τΔΦπ])/).map((part, i) =>
    LOWERED[part] ? (
      <sub key={i}>{LOWERED[part]}</sub>
    ) : // The formulas' own letters have a τ that looks like a T.
    part === "τ" ? (
      <span key={i} className="sim-tau">
        τ
      </span>
    ) : // And none of these at all: another font's would stand taller than the rest.
    part === "Δ" || part === "Φ" || part === "π" ? (
      <span key={i} className="sim-greek">
        {part}
      </span>
    ) : (
      part
    ),
  );

/** Named set-ups, one press away. */
export function CasesField<S>({
  cases,
  found,
  state,
  onChange,
}: {
  cases: Cases<S>;
  found: ReadonlyMap<string, string>;
  state: S;
  onChange: (next: S) => void;
}) {
  const id = useId();
  const now = cases.now(state);
  const note = cases.note?.(state);
  return (
    <div className="sim-ctl" data-control="cases">
      <span className="sim-lab" id={id}>
        {cases.label}
      </span>
      <div className="sim-seg" data-long="" role="group" aria-labelledby={id}>
        {cases.options.map((o) =>
          o.after && !found.has(o.after) ? null : (
            <button
              key={o.id}
              type="button"
              aria-pressed={o.id === now}
              onClick={() => onChange(o.set(state))}
            >
              {o.label}
            </button>
          ),
        )}
      </div>
      {note && <span className="sim-muted">{note}</span>}
    </div>
  );
}

/** What happens with this set-up: always open, because it answers every change. */
export function HappensPart({ happens: h }: { happens: Happens }) {
  return (
    <section className="sim-happens" aria-label={t("sim.happens")} data-happens="">
      <b>{h.title}</b>
      {h.formulas.map((f) => (
        <p className="sim-formula" key={f.formula}>
          <span>{lowered(f.formula)}</span>
          <span>{lowered(f.worked)}</span>
          <small>{f.says}</small>
        </p>
      ))}
      <dl>
        {h.rows.map((r) => (
          <div key={r.id} data-row={r.id}>
            <dt>{r.name}</dt>
            <dd>
              <span>{r.value}</span> {r.change && <small>{r.change}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <p>{h.why}</p>
    </section>
  );
}

/** One of a few choices, as pressed buttons (the wires). */
export function ChoiceField<S>({
  control,
  state,
  onChange,
}: {
  control: ChoiceControl<S>;
  state: S;
  onChange: (next: S) => void;
}) {
  const id = useId();
  const value = control.get(state);
  return (
    <div className="sim-ctl" data-control={control.id}>
      <span className="sim-lab" id={id}>
        {control.label}
      </span>
      <div
        className="sim-seg"
        data-long={control.long ? "" : undefined}
        role="group"
        aria-labelledby={id}
      >
        {control.options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(control.set(state, o.value))}
          >
            {o.label}
          </button>
        ))}
      </div>
      {control.note ? <span className="sim-muted">{control.note(state)}</span> : null}
    </div>
  );
}

/** A part of the panel for those who want more: closed until asked for, and drawn only when open. */
export function More({
  id,
  title,
  open,
  onOpen,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details
      className="sim-more"
      open={open}
      onToggle={(e) => {
        if (e.currentTarget.open !== open) onOpen(e.currentTarget.open);
      }}
      data-more={id}
      data-tour={id}
    >
      <summary>{title}</summary>
      {open && <div>{children}</div>}
    </details>
  );
}
