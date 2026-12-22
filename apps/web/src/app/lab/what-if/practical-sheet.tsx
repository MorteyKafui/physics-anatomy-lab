"use client";
// What if for every practical other than the pendulum (FixExperiment board, "What if: converging
// lens"; the pendulum's own panel is pendulum-sheet.tsx). The controls, their limits and every
// prediction come from the practical's model in packages/experiments. Offline, not marked.
// Loaded the first time it opens.
import { whatIfModelFor, type WhatIfQuantity, type WhatIfSet } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/what-if";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@pa/ui/components/sheet";
import { useState } from "react";

import { startWhatIf } from "../use-attempt";
import { controlText, whatIfGroup } from "./control-text";
import { practicalWhatIfStart } from "./starts";

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
const shown = (q: WhatIfQuantity) =>
  q.value === undefined ? "–" : `${q.value.toFixed(q.digits)}${q.unit ? ` ${q.unit}` : ""}`;

export function PracticalWhatIf({
  experiment,
  open,
  onOpenChange,
}: {
  experiment: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const model = whatIfModelFor(experiment);
  const [set, setSet] = useState<WhatIfSet>(() => model?.asSet ?? {});
  if (!model) return null;
  const g = whatIfGroup(experiment);
  const start = practicalWhatIfStart(experiment, set);
  const base = model.predict(model.asSet);
  const yours = model.predict(set);
  const change = (id: string, value: number) => setSet((s) => ({ ...s, [id]: value }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        <div className="flex flex-col gap-4 p-5">
          <SheetTitle className="font-display text-2xl font-bold">
            {t("lab.whatIf.title")}
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            {t("lab.whatIf.intro")}
          </SheetDescription>

          {model.controls.map((c) => {
            const { label, value: textOf } = controlText(experiment, c);
            const value = set[c.id]!;
            if (c.kind === "slider") {
              const text = textOf(value);
              return (
                <label key={c.id} className="flex flex-col gap-1.5 text-sm text-soft">
                  <span className="flex justify-between">
                    {label} <span className="font-mono text-foreground">{text}</span>
                  </span>
                  <input
                    type="range"
                    className="w-full accent-primary"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    value={value}
                    aria-valuetext={text}
                    onChange={(e) => change(c.id, Number(e.target.value))}
                  />
                </label>
              );
            }
            const labelId = `what-if-${c.id}`;
            return (
              <div key={c.id} className="flex flex-col gap-1.5 text-sm text-soft">
                <span id={labelId}>{label}</span>
                <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
                  {c.options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={value === o.value}
                      onClick={() => change(c.id, o.value)}
                      className={cn(
                        "min-h-9 border px-3 text-foreground",
                        value === o.value
                          ? "border-primary bg-primary/15"
                          : "border-border hover:bg-muted",
                      )}
                    >
                      {textOf(o.value)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          <section
            aria-live="polite"
            className="flex flex-col gap-2 border border-border bg-surface p-3.5"
          >
            <h3 className="text-xs text-muted-foreground">{t("lab.whatIf.predicts")}</h3>
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-1.5 text-sm">
              <span />
              <span className="text-xs text-muted-foreground">{t("lab.whatIf.asSet")}</span>
              <span className="text-xs text-muted-foreground">{t("lab.whatIf.yours")}</span>
              {yours.quantities.map((q, i) => (
                <Row
                  key={q.id}
                  name={msg(`whatIf.${g}.quantity.${q.id}`)}
                  asSet={shown(base.quantities[i]!)}
                  yours={shown(q)}
                />
              ))}
            </div>
            {yours.notes.map((note) => (
              <p key={note.key} className="text-xs text-muted-foreground">
                {msg(
                  `whatIf.${g}.note.${note.key}`,
                  note.params as Record<string, string | number>,
                )}
              </p>
            ))}
            <p className="text-xs text-muted-foreground">{msg(`whatIf.${g}.model`)}</p>
            {start && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  onClick={() =>
                    void startWhatIf(experiment, start).then(() => window.location.reload())
                  }
                >
                  {t("lab.whatIf.bench")}
                </Button>
                <span className="text-xs text-muted-foreground">{t("lab.whatIf.benchNote")}</span>
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Row({ name, asSet, yours }: { name: string; asSet: string; yours: string }) {
  return (
    <>
      <span>{name}</span>
      <span className="font-mono text-muted-foreground">{asSet}</span>
      <span className="font-mono text-accent-text">{yours}</span>
    </>
  );
}
