"use client";
// Right and wrong on the bench, Tricky steps and step times (design/mockups/GoodBadLabels.dc.html,
// approved by Mortey on 18 December 2026), the same in every practical: numbered pins on the parts
// the step's precautions are about, and in the coach each precaution's right way beside its wrong
// way, with the number each gives. It loads after the bench, with its words, so the lab's first
// download carries neither. Each practical declares its own labels, Tricky steps and times
// (@pa/experiments/bench-labels-<practical>); every number is worked out there from packages/physics.
import type { Step } from "@pa/engine";
import type { BenchLabel, BenchLabels } from "@pa/experiments/bench-labels";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/bench-labels";
import { cn } from "@pa/ui";
import { useEffect, useRef, useState } from "react";

const w = (key: string, params?: Readonly<Record<string, string | number>>) =>
  t(key as MessageKey, params as Record<string, string | number> | undefined);
const words = (experiment: string, l: BenchLabel) => {
  const k = `lab.labels.${experiment}.${l.id}`;
  return {
    title: w(`${k}.title`),
    good: w(`${k}.good`, l.good),
    goodValue: w(`${k}.goodValue`, l.good),
    bad: w(`${k}.bad`, l.bad),
    badValue: w(`${k}.badValue`, l.bad),
    why: w(`${k}.why`, l.bad),
  };
};

/** What the step strip shows of a practical's labels: its Tricky steps and each step's time. */
export interface StepMarks {
  readonly tricky: ReadonlySet<Step>;
  readonly word: string;
  readonly time: (step: Step) => string;
  /** The time as a screen reader says it, after the step's name. */
  readonly said: (step: Step) => string;
  readonly total: string;
}

export function stepMarks(labels: BenchLabels, steps: readonly Step[]): StepMarks {
  const total = steps.reduce((sum, s) => sum + labels.minutes[s], 0);
  return {
    tricky: new Set(labels.tricky),
    word: t("lab.steps.tricky"),
    time: (s) => t("lab.steps.minutes", { n: labels.minutes[s] }),
    said: (s) =>
      [
        t("lab.steps.minutesSaid", { n: labels.minutes[s] }),
        ...(labels.tricky.includes(s) ? [t("lab.steps.tricky").toLowerCase()] : []),
      ].join(", "),
    total: t("lab.steps.total", { n: total }),
  };
}

type Spot = { x: number; y: number } | undefined;

/** Where a part's pin goes in the view's box, in its pixels; undefined when it is out of sight. */
function spotOf(box: HTMLElement, l: BenchLabel): Spot {
  const o = box.getBoundingClientRect();
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const n of box.querySelectorAll(`[data-part="${l.part}"]`)) {
    const r = n.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    x0 = Math.min(x0, r.left);
    y0 = Math.min(y0, r.top);
    x1 = Math.max(x1, r.right);
    y1 = Math.max(y1, r.bottom);
  }
  if (x0 === Infinity) return undefined;
  const [fx, fy] = l.at ?? [0.5, 0.5];
  const x = x0 + (x1 - x0) * fx - o.left;
  const y = y0 + (y1 - y0) * fy - o.top;
  return x < 0 || y < 0 || x > o.width || y > o.height ? undefined : { x, y };
}

/**
 * The numbered pins over the bench view, on the parts the step's labels are about. They follow
 * the parts as the student moves them and the view zooms, a few times a second, and hide while
 * the step camera is moving.
 */
export function BenchPins({ labels }: { labels: readonly BenchLabel[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState<readonly Spot[]>([]);
  useEffect(() => {
    const update = () => {
      const box = layer.current?.parentElement;
      if (!box) return;
      const moving = box.closest("[data-camera]")?.getAttribute("data-camera") === "playing";
      const next = labels.map((l) => (moving ? undefined : spotOf(box, l)));
      setSpots((was) =>
        was.length === next.length &&
        was.every((s, i) => {
          const n = next[i];
          return s === n || (s && n && Math.abs(s.x - n.x) < 0.5 && Math.abs(s.y - n.y) < 0.5);
        })
          ? was
          : next,
      );
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [labels]);
  return (
    <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0" data-label-pins>
      {labels.map((l, i) => {
        const s = spots[i];
        return s ? (
          <span
            key={l.id}
            data-label-pin={l.id}
            className="absolute flex size-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center border-2 border-background bg-foreground font-mono text-xs font-semibold text-background outline outline-1 outline-foreground"
            style={{ left: s.x, top: s.y }}
          >
            {i + 1}
          </span>
        ) : null;
      })}
    </div>
  );
}

/** The step's labels in the coach: each right way beside its wrong way, numbered as the pins. */
export function LabelCards({
  experiment,
  labels,
  on,
  onToggle,
}: {
  experiment: string;
  labels: readonly BenchLabel[];
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <section aria-label={t("lab.labels.heading")} className="flex flex-col gap-2" data-bench-labels>
      <div className="flex items-center gap-2">
        <span className="flex-1 font-semibold">{t("lab.labels.heading")}</span>
        <button
          type="button"
          aria-pressed={!on}
          className="h-8 border border-border px-2 text-sm hover:bg-raised"
          onClick={onToggle}
        >
          {on ? t("lab.labels.hide") : t("lab.labels.show")}
        </button>
      </div>
      {on && (
        <>
          <ol className="flex flex-col gap-2">
            {labels.map((l, i) => {
              const x = words(experiment, l);
              return (
                <li
                  key={l.id}
                  data-label={l.id}
                  className="flex flex-col border border-border bg-background"
                >
                  <span className="flex items-center gap-2 border-b border-border px-3 py-2 text-xs text-muted-foreground">
                    <span
                      aria-hidden
                      className="flex size-[18px] items-center justify-center bg-foreground font-mono text-[11px] font-semibold text-background"
                    >
                      {i + 1}
                    </span>
                    {x.title}
                  </span>
                  <Row tone="right" text={x.good} value={x.goodValue} />
                  <Row tone="wrong" text={x.bad} value={x.badValue} why={x.why} />
                </li>
              );
            })}
          </ol>
          <span className="text-xs text-muted-foreground">{t("lab.labels.hint")}</span>
        </>
      )}
    </section>
  );
}

function Row({
  tone,
  text,
  value,
  why,
}: {
  tone: "right" | "wrong";
  text: string;
  value: string;
  why?: string;
}) {
  const right = tone === "right";
  return (
    <span
      className={cn(
        "grid grid-cols-[20px_minmax(0,1fr)] gap-x-2 gap-y-0.5 px-3 py-2",
        !right && "border-t border-border",
      )}
    >
      <span
        aria-hidden
        className={cn("text-base leading-5 font-bold", right ? "text-ok" : "text-danger")}
      >
        {right ? "✓" : "✗"}
      </span>
      <span className="text-sm">
        <span className="sr-only">{right ? t("lab.labels.right") : t("lab.labels.wrong")}: </span>
        {text}
      </span>
      <span className={cn("col-start-2 font-mono text-xs", right ? "text-ok" : "text-danger")}>
        {value}
      </span>
      {why && <span className="col-start-2 text-xs text-muted-foreground">{why}</span>}
    </span>
  );
}

/** At a Tricky step, why it is tricky: the usual ways candidates lose marks there. */
export function TrickyCard({
  experiment,
  step,
  labelled,
}: {
  experiment: string;
  step: Step;
  /** Whether the step has labels on the bench. */
  labelled: boolean;
}) {
  const reasons = w(`lab.tricky.${experiment}.${step}`)
    .split(/(?<=\.)\s+/)
    .filter(Boolean);
  return (
    <section
      aria-label={t("lab.tricky.heading", { step: t(`lab.steps.${step}` as MessageKey) })}
      className="flex flex-col gap-2 border border-warn bg-background p-3.5"
      data-tricky={step}
    >
      <span className="flex items-center gap-2 font-semibold">
        <span className="border border-warn bg-warn-wash px-1.5 text-xs font-normal text-warn">
          {t("lab.steps.tricky")}
        </span>
        {t(`lab.steps.${step}` as MessageKey)}
      </span>
      <span className="text-sm text-soft">{t("lab.tricky.intro")}</span>
      <ul className="list-disc pl-5 text-sm text-soft">
        {reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {labelled && <span className="text-xs text-muted-foreground">{t("lab.tricky.labels")}</span>}
    </section>
  );
}
