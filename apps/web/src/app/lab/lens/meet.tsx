"use client";

import { LensFigure, LensPartView, type LensPart } from "@pa/apparatus/converging-lens-figure";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useState, type MouseEvent } from "react";

import { LENS_APPARATUS, lettersFor, partName, type LensMethod } from "./shelf-state";

const P = "experiments.lens";

/** The numbers a part card quotes, from the packages (AGENTS.md rule 1). */
export interface LensCardParams {
  /** The lens's marked focal length and its diameter, cm. */
  f: number;
  aperture: number;
  /** The scale's least count and length, cm. */
  least: number;
  length: number;
  /** The screen's height and the gauze's size, cm. */
  screen: number;
  gauze: number;
}

/**
 * Meet the apparatus for a lens experiment (PartCard board): every part, chosen from a row of
 * chips or by a tap on the bench. The card gives its real look and the part taken apart, what it
 * is for, how to handle it, its least count and how the ray diagram draws it.
 */
export function LensMeet({
  method,
  params,
  onDone,
}: {
  method: LensMethod;
  params: LensCardParams;
  onDone?: () => void;
}) {
  const parts = LENS_APPARATUS[method];
  const letters = lettersFor(method);
  const [part, setPart] = useState<LensPart>(parts[0]!);
  const [apart, setApart] = useState(false);
  const i = parts.indexOf(part);
  const next = parts[i + 1];
  const choose = (p: LensPart | undefined) => {
    if (!p) return;
    setPart(p);
    setApart(false);
  };
  const partAt = (e: MouseEvent) => {
    const p = (e.target as Element).closest("[data-part]")?.getAttribute("data-part");
    return p && (parts as readonly string[]).includes(p) ? (p as LensPart) : undefined;
  };
  const vars = { ...params };

  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.meet.fig`)}</p>
        <h2 className="font-semibold">{t(`${P}.meet.title`)}</h2>
      </div>
      <div role="tablist" aria-label={t(`${P}.meet.title`)} className="flex flex-wrap gap-1.5">
        {parts.map((p) => (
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
              {letters[p]}
            </span>
            {partName(p)}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* The bench: a tap on a part chooses it. */}
        <div
          className="cursor-pointer self-start border border-border bg-surface p-2"
          onClick={(e) => choose(partAt(e))}
        >
          <LensFigure
            parts={parts}
            at={
              method === "screen"
                ? { raybox: 0.1, lens: 0.3, screen: 0.6 }
                : { "pin-object": 0.1, lens: 0.3, "pin-search": 0.6 }
            }
            highlight={part}
            letters={{ [part]: letters[part] }}
            label={t(`${P}.meet.benchAlt`, { part: partName(part) })}
            className="mx-auto w-full"
          />
        </div>
        <section
          aria-labelledby="part-card-title"
          className="flex flex-col gap-3 border border-border bg-surface p-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center bg-primary font-mono text-primary-foreground">
              {letters[part]}
            </span>
            <h3 id="part-card-title" className="font-display text-xl font-bold">
              {partName(part)}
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
                {t(a ? `${P}.meet.apart` : `${P}.meet.real`)}
              </button>
            ))}
          </div>
          <div className="flex h-44 items-center justify-center border border-border bg-background p-2">
            <LensPartView part={part} apart={apart} label={partName(part)} className="size-full!" />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t(`${P}.meet.for`)}</dt>
              <dd>{t(`${P}.parts.${part}.what` as MessageKey, vars)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t(`${P}.meet.handle`)}</dt>
              <dd>{t(`${P}.parts.${part}.handle` as MessageKey, vars)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t(`${P}.meet.least`)}</dt>
              <dd>{t(`${P}.parts.${part}.least` as MessageKey, vars)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t(`${P}.meet.symbol`)}</dt>
              <dd>{t(`${P}.parts.${part}.symbol` as MessageKey)}</dd>
            </div>
          </dl>
          <Button className="self-start" onClick={() => (next ? choose(next) : onDone?.())}>
            {next ? t(`${P}.meet.next`) : t(`${P}.meet.done`)}
          </Button>
        </section>
      </div>
    </div>
  );
}
