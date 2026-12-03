"use client";

import {
  PENDULUM_LAB_VIEWBOX,
  PendulumBench,
  PendulumDiagram,
  PendulumPartView,
} from "@pa/apparatus";
import { PENDULUM_PARTS } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { METRE_RULE } from "@pa/instruments";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useState, type MouseEvent } from "react";

/** Every part of the pendulum's apparatus, with the metre rule the student reads l from. */
export const APPARATUS = [...PENDULUM_PARTS, "rule"] as const;
export type Apparatus = (typeof APPARATUS)[number];

/** The letter each part is keyed by, as on the bench and in an exam diagram. */
export const LETTERS = Object.fromEntries(
  APPARATUS.map((p, i) => [p, String.fromCharCode(65 + i)]),
) as Record<Apparatus, string>;

const V = PENDULUM_LAB_VIEWBOX;
const P = "experiments.simple-pendulum.parts";
const name = (p: Apparatus) => t(`${P}.${p}.name` as MessageKey);

/** Which part a tap on the figure or the diagram landed on. */
function partAt(e: MouseEvent): Apparatus | undefined {
  const el = (e.target as Element).closest("[data-part]");
  const p = el?.getAttribute("data-part");
  return p && (APPARATUS as readonly string[]).includes(p) ? (p as Apparatus) : undefined;
}

/**
 * Meet the apparatus (PartCard board): every part of the set-up, chosen from a row of chips, by a
 * tap on the bench or on the exam diagram. The bench and the diagram light the same part. The
 * card gives its real look and the part taken apart, what it is for, how to handle it, its least
 * count and how a diagram draws it.
 */
export function MeetApparatus({
  whatParams,
  onDone,
}: {
  /** The numbers the parts' descriptions quote, from the packages (AGENTS.md rule 1). */
  whatParams: { leastCount: number; reaction: number; swings: number };
  /** Called after the last part's card, from "Got it". */
  onDone?: () => void;
}) {
  const [part, setPart] = useState<Apparatus>("base");
  const { leastCount } = whatParams;
  const [apart, setApart] = useState(false);
  const i = APPARATUS.indexOf(part);
  const next = APPARATUS[i + 1];
  const least =
    part === "watch"
      ? t(`${P}.watch.leastCount` as MessageKey, { leastCount })
      : part === "rule"
        ? t(`${P}.rule.leastCount` as MessageKey, { leastCount: METRE_RULE.resolution })
        : t(`${P}.leastCount.none` as MessageKey);
  const choose = (p: Apparatus | undefined) => {
    if (!p) return;
    setPart(p);
    setApart(false);
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">{t("experiments.simple-pendulum.meet.fig")}</p>
        <h2 className="font-semibold">{t("experiments.simple-pendulum.meet.title")}</h2>
      </div>
      <div
        role="tablist"
        aria-label={t("experiments.simple-pendulum.meet.title")}
        className="flex flex-wrap gap-1.5"
      >
        {APPARATUS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={p === part}
            onClick={() => choose(p)}
            className={cn(
              "flex items-center gap-2 border px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-ring",
              p === part ? "border-primary bg-raised" : "border-border bg-surface",
            )}
          >
            <span
              className={cn(
                "flex size-5 items-center justify-center font-mono text-xs",
                p === part ? "bg-primary text-primary-foreground" : "bg-raised",
              )}
            >
              {LETTERS[p]}
            </span>
            {name(p)}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
        {/* The bench: a tap on a part chooses it. */}
        <div
          className="cursor-pointer border border-border bg-surface p-2"
          onClick={(e) => choose(partAt(e))}
        >
          <PendulumBench
            angle={0}
            stopwatchSeconds={0}
            rule
            highlight={part}
            letters={{ [part]: LETTERS[part] }}
            viewBox={`${V.x} ${V.y} ${V.width} ${V.height}`}
            label={t("experiments.simple-pendulum.meet.benchAlt", { part: name(part) })}
            className="mx-auto max-h-[52dvh] w-auto"
          />
        </div>
        <div className="flex flex-col gap-2 border border-border bg-surface p-3 text-foreground">
          <span className="text-sm text-muted-foreground">
            {t("experiments.simple-pendulum.meet.diagram")}
          </span>
          <div className="cursor-pointer" onClick={(e) => choose(partAt(e))}>
            <PendulumDiagram
              highlight={part}
              letters={LETTERS}
              label={t("experiments.simple-pendulum.meet.diagramAlt")}
            />
          </div>
          <span className="text-sm text-muted-foreground">
            {t("experiments.simple-pendulum.meet.both")}
          </span>
        </div>
        <section
          aria-labelledby="part-card-title"
          className="flex flex-col gap-3 border border-border bg-surface p-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center bg-primary font-mono text-primary-foreground">
              {LETTERS[part]}
            </span>
            <h3 id="part-card-title" className="font-display text-xl font-bold">
              {name(part)}
            </h3>
          </div>
          <div role="group" className="flex self-start border border-border">
            {([false, true] as const).map((a) => (
              <button
                key={String(a)}
                type="button"
                aria-pressed={apart === a}
                onClick={() => setApart(a)}
                className={cn(
                  "px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-ring",
                  apart === a ? "bg-foreground text-background" : "",
                )}
              >
                {t(
                  a
                    ? "experiments.simple-pendulum.meet.apart"
                    : "experiments.simple-pendulum.meet.real",
                )}
              </button>
            ))}
          </div>
          <div className="flex h-40 items-center justify-center border border-border bg-background p-2">
            <PendulumPartView
              part={part}
              apart={apart}
              label={name(part)}
              className="max-h-full w-auto"
            />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t("experiments.simple-pendulum.meet.for")}</dt>
              <dd>{t(`${P}.${part}.what` as MessageKey, whatParams)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">
                {t("experiments.simple-pendulum.meet.handle")}
              </dt>
              <dd>{t(`${P}.${part}.handle` as MessageKey)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {t("experiments.simple-pendulum.meet.least")}
              </dt>
              <dd>{least}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {t("experiments.simple-pendulum.meet.symbol")}
              </dt>
              <dd>{t(`${P}.${part}.symbol` as MessageKey)}</dd>
            </div>
          </dl>
          <Button className="self-start" onClick={() => (next ? choose(next) : onDone?.())}>
            {next
              ? t("experiments.simple-pendulum.meet.next")
              : t("experiments.simple-pendulum.meet.done")}
          </Button>
        </section>
      </div>
    </div>
  );
}
