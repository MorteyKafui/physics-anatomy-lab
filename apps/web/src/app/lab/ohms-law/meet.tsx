"use client";

import { OhmsLawFigure, OhmsLawPartView, type OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import { CORRECT_LEADS } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useState, type MouseEvent } from "react";

import { OhmsLawDiagram } from "./diagram";
import { LETTERS, OHMS_LAW_APPARATUS, partName } from "./shelf-state";

const P = "experiments.ohms-law";

/** Which part a tap on the figure or the diagram landed on. */
function partAt(e: MouseEvent): OhmsLawPart | undefined {
  const el = (e.target as Element).closest("[data-part]");
  const p = el?.getAttribute("data-part");
  return p && (OHMS_LAW_APPARATUS as readonly string[]).includes(p)
    ? (p as OhmsLawPart)
    : undefined;
}

/** The numbers a part card quotes, from the packages (AGENTS.md rule 1). */
export interface OhmsLawCardParams {
  emf: number;
  ohms: number;
  ammeterLeast: number;
  ammeterMax: number;
  voltmeterLeast: number;
  voltmeterMax: number;
  ruleLeast: number;
  wireLength: number;
}

/**
 * Meet the apparatus for Ohm's law (PartCard board): every part, chosen from a row of chips, by a
 * tap on the bench or on the circuit diagram. The bench and the diagram light the same part. The
 * card gives its real look and the part taken apart, what it is for, how to handle it, its least
 * count and how the diagram draws it.
 */
export function OhmsLawMeet({
  params,
  onDone,
}: {
  params: OhmsLawCardParams;
  /** Called after the last part's card, from "Got it". */
  onDone?: () => void;
}) {
  const [part, setPart] = useState<OhmsLawPart>("cells");
  const [apart, setApart] = useState(false);
  const i = OHMS_LAW_APPARATUS.indexOf(part);
  const next = OHMS_LAW_APPARATUS[i + 1];
  const least =
    part === "ammeter"
      ? t(`${P}.parts.ammeter.leastCount`, { least: params.ammeterLeast, max: params.ammeterMax })
      : part === "voltmeter"
        ? t(`${P}.parts.voltmeter.leastCount`, {
            least: params.voltmeterLeast,
            max: params.voltmeterMax,
          })
        : part === "wire"
          ? t(`${P}.parts.wire.leastCount`, { least: params.ruleLeast })
          : t(`${P}.parts.leastCountNone`);
  const choose = (p: OhmsLawPart | undefined) => {
    if (!p) return;
    setPart(p);
    setApart(false);
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.meet.fig`)}</p>
        <h2 className="font-semibold">{t(`${P}.meet.title`)}</h2>
      </div>
      <div role="tablist" aria-label={t(`${P}.meet.title`)} className="flex flex-wrap gap-1.5">
        {OHMS_LAW_APPARATUS.map((p) => (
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
            {partName(p)}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)_minmax(0,1fr)]">
        {/* The bench: a tap on a part chooses it. */}
        <div
          className="cursor-pointer border border-border bg-surface p-2"
          onClick={(e) => choose(partAt(e))}
        >
          <OhmsLawFigure
            leads={part === "leads" ? CORRECT_LEADS : []}
            keyClosed
            jockey={{ at: 0.5, pressed: true }}
            highlight={part}
            letters={{ [part]: LETTERS[part] }}
            label={t(`${P}.meet.benchAlt`, { part: partName(part) })}
            className="mx-auto w-full"
          />
        </div>
        <div className="flex flex-col gap-2 border border-border bg-surface p-3 text-foreground">
          <span className="text-sm text-muted-foreground">{t(`${P}.meet.diagram`)}</span>
          <div className="cursor-pointer" onClick={(e) => choose(partAt(e))}>
            <OhmsLawDiagram highlight={part} letters={LETTERS} />
          </div>
          <span className="text-sm text-muted-foreground">{t(`${P}.meet.both`)}</span>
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
          <div className="flex h-40 items-center justify-center border border-border bg-background p-2">
            <OhmsLawPartView
              part={part}
              apart={apart}
              label={partName(part)}
              className="max-h-full w-auto"
            />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t(`${P}.meet.for`)}</dt>
              <dd>{t(`${P}.parts.${part}.what` as MessageKey, { ...params })}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t(`${P}.meet.handle`)}</dt>
              <dd>{t(`${P}.parts.${part}.handle` as MessageKey)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t(`${P}.meet.least`)}</dt>
              <dd>{least}</dd>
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
