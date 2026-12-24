"use client";

import { t } from "@pa/i18n";
import { memo, useId, useMemo, useState } from "react";

import { NumberField } from "./controls";
import { shown } from "./logic";
import type { NumberControl } from "./types";
import { judge, survey, type Effect, type Stretch, type Walk } from "./walk";

const signed = (n: number, decimals: number) =>
  `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(decimals)}`;

function Effects({
  id,
  title,
  list,
  none,
  fresh,
}: {
  id: string;
  title: string;
  list: readonly Effect[];
  none: string;
  fresh?: boolean;
}) {
  return (
    <section aria-labelledby={id} data-new={fresh ? "" : undefined}>
      <h3 id={id}>{title}</h3>
      {list.length ? (
        <ul>
          {list.map((e) => (
            <li key={e.id} data-effect={e.id}>
              <b>{e.name}</b>
              <span>{e.words()}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{none}</p>
      )}
    </section>
  );
}

/**
 * "Where the model breaks" (design/mockups/ModelBreaks.dc.html), at the foot of every simulation's
 * panel: a slider walks one thing from where the formula holds to where it fails, with both
 * predictions, the gap, and what starts to matter. It keeps its own place on the walk, so moving
 * it redraws only this card; the bench does not change.
 */
function Panel<S>({
  walk,
  state,
  found,
  onCross,
}: {
  walk: Walk<S>;
  state: S;
  /** What was said when the visitor crossed, or null until they do. */
  found: string | null;
  /** The visitor has walked from one side of the breaking point to the other. */
  onCross: (why: string) => void;
}) {
  const id = useId();
  const [x, setX] = useState(walk.start);
  const now = judge(walk, state, x);
  const { curve, stretches } = useMemo(() => survey(walk, state), [walk, state]);
  const { spec, unit, answer, gap } = walk;
  const at = (v: number) => ((v - spec.min) / (spec.max - spec.min)) * 100;
  const withUnit = (v: number) => `${shown(v, spec)} ${unit}`;

  const control: NumberControl<number> = {
    kind: "number",
    id: "walk",
    label: walk.label,
    unit,
    unitName: walk.unitName,
    spec,
    get: (v) => v,
    set: (_, v) => v,
  };
  const move = (next: number) => {
    setX(next);
    const edge = stretches.length > 1 ? stretches[0]?.to : undefined;
    if (edge === undefined) return;
    if (judge(walk, state, next).holds !== judge(walk, state, walk.start).holds)
      onCross(walk.prompt.why(withUnit(edge)));
  };
  const keyOf = (s: Stretch, i: number) => {
    const whole = stretches.length === 1;
    if (s.holds) return t(whole ? "sim.walk.holdsAll" : "sim.walk.holds");
    if (whole) return t("sim.walk.breaksAll");
    return i === 0
      ? t("sim.walk.breaksBelow", { x: withUnit(s.to) })
      : t("sim.walk.breaksPast", { x: withUnit(s.from) });
  };

  // The graph shows ten steps' worth of gap, or as much as it takes to keep the point on it.
  const step = walk.step(state);
  const biggest = Math.max(step, ...curve.map(([, g]) => g));
  const top = Math.max(Math.min(biggest, step * 10), Math.abs(now.gap)) * 1.05;
  const up = (g: number) => (g / top) * 100;
  const path = curve
    .map(([v, g], i) => `${i ? "L" : "M"}${at(v).toFixed(2)} ${(100 - up(g)).toFixed(2)}`)
    .join("");

  return (
    <section className="sim-walk" aria-label={t("sim.walk.title")} data-walk>
      <p className="sim-walk-lead">{walk.lead}</p>
      <p className="sim-walk-try" data-prompt="walk" data-found={found ? "" : undefined}>
        {found ? (
          <>
            <b>{t("sim.try.found")}</b> {found}
          </>
        ) : (
          walk.prompt.text
        )}
      </p>
      <div>
        <NumberField control={control} state={x} onChange={move} walk />
        <div className="sim-walk-strip" aria-hidden="true">
          {stretches.map((s) => (
            <i key={s.from} data-holds={s.holds} style={{ width: `${at(s.to) - at(s.from)}%` }} />
          ))}
        </div>
        <p className="sim-walk-key">
          {stretches.map((s, i) => (
            <span key={s.from}>{keyOf(s, i)}</span>
          ))}
        </p>
      </div>
      <dl className="sim-walk-vs">
        <div>
          <dt>{walk.formulaLabel}</dt>
          <dd data-formula="">
            {now.formula.toFixed(answer.decimals)} {answer.unit}
          </dd>
        </div>
        <div>
          <dt>{walk.fullLabel}</dt>
          <dd data-full="">
            {now.full.toFixed(answer.decimals)} {answer.unit}
          </dd>
        </div>
        <div data-holds={now.holds}>
          <dt>{t("sim.walk.gap")}</dt>
          <dd data-gap="">
            {signed(now.gap, gap.decimals)} {gap.unit}
            <small>
              {/* A formula that says nought leaves nothing to take a percentage of. */}
              {t(Number(now.formula.toFixed(9)) === 0 ? "sim.walk.gapOfNone" : "sim.walk.gapNote", {
                percent: now.percent.toFixed(2),
                n: now.steps.toFixed(1),
                steps: walk.stepsName,
              })}
            </small>
          </dd>
        </div>
      </dl>
      <p className="sim-walk-verdict" data-holds={now.holds} role="status">
        <b>{t(now.holds ? "sim.walk.holdsHere" : "sim.walk.breaksHere")}</b>{" "}
        {now.holds
          ? t("sim.walk.holdsWhy", { step: walk.stepWords(state) })
          : t("sim.walk.breaksWhy", { n: now.steps.toFixed(1), step: walk.stepWords(state) })}
      </p>
      <div
        className="sim-walk-graph"
        role="img"
        aria-label={t("sim.walk.graph", {
          label: walk.label,
          x: withUnit(x),
          gap: `${Math.abs(now.gap).toFixed(gap.decimals)} ${gap.unit}`,
        })}
      >
        <span className="sim-walk-title">{t("sim.walk.graphY", { unit: gap.unit })}</span>
        <div className="sim-walk-y">
          <span>{top.toFixed(1)}</span>
          <span>0</span>
        </div>
        <div className="sim-walk-plot">
          <div className="sim-walk-band" style={{ height: `${up(step)}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d={path} />
          </svg>
          <i style={{ left: `${at(x)}%`, bottom: `${up(Math.abs(now.gap))}%` }} />
        </div>
        <div className="sim-walk-x">
          <span>{shown(spec.min, spec)}</span>
          <span>
            {walk.label} / {unit}
          </span>
          <span>{shown(spec.max, spec)}</span>
        </div>
        <span className="sim-walk-bandkey">{t("sim.walk.band")}</span>
      </div>
      <div className="sim-walk-lists">
        <Effects
          id={`${id}-new`}
          title={t("sim.walk.new")}
          list={now.matters}
          none={t("sim.walk.newNone")}
          fresh
        />
        <Effects
          id={`${id}-safe`}
          title={t("sim.walk.safe")}
          list={now.safe}
          none={t("sim.walk.safeNone")}
        />
      </div>
      <p className="sim-muted">{t("sim.walk.note", { step: walk.stepWords(state) })}</p>
    </section>
  );
}

/** Redrawn when the bench or the walk moves, not at every change on the screen round it. */
export const WalkPanel = memo(Panel) as typeof Panel;
