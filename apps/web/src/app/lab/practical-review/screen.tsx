"use client";
// Review for every practical other than the pendulum (FixExperiment board, "Review: every
// practical"; the pendulum's own Review.dc.html screen is review-screen.tsx): each run's result
// beside the value marked on the apparatus, every mistake the coach raised or that is still in the
// result, and Redo from any step. Runs live on this device; nothing is sent.
import type { Finding } from "@pa/analysis";
import {
  coachProjection,
  decide,
  replay,
  STEPS,
  type Attempt,
  type Command,
  type Json,
  type LabEvent,
  type NewEvent,
  type Step,
} from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import { cn, LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { coachHistory } from "../coach-history";
import { shownSteps, stepPlace } from "../lab-steps";
import { LessonReview } from "../lesson-review";
import { redoableSteps } from "../run-review";
import { appendTo, currentRunId, listRuns, startRun } from "../use-attempt";
import { REVIEW_SOURCES, type ReviewResult } from "./sources";
import { WatchPair, type WatchFor } from "./watch";

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
const stepName = (s: Step) => msg(`lab.steps.${s}`);
const signed = (p: number) => `${p > 0 ? "+" : p < 0 ? "−" : ""}${Math.abs(p).toFixed(1)}%`;

/** Where each kind of mistake is put right. */
const STEP_FOR: Record<string, Step> = {
  apparatus: "build",
  measurement: "measure",
  tabulation: "tabulate",
  graph: "plot",
  analysis: "analyse",
  writing: "report",
};

interface Mistake {
  rule: string;
  skill: string;
  key: string;
  params: Record<string, string | number>;
  step: Step;
  stillIn: boolean;
}

interface Run {
  attempt: Attempt;
  events: LabEvent[];
  n: number;
  results: ReviewResult[];
  mistakes: Mistake[];
  feedbackRead: boolean;
  analysed: boolean;
  /** The run's readings as recorded, for Watch both's pictures. */
  readings: readonly { id: string; data: Json }[];
}

/** Every mistake once: the coach's history first (it knows the step), then what is still there. */
function mistakesOf(attempt: Attempt, events: readonly LabEvent[], now: readonly Finding[]) {
  const byRule = new Map<string, Mistake>();
  for (const h of coachHistory(attempt, events))
    if (!byRule.has(h.rule)) byRule.set(h.rule, { ...h, stillIn: false });
  for (const f of now) {
    const known = byRule.get(f.rule);
    byRule.set(f.rule, {
      rule: f.rule,
      skill: f.skill,
      key: f.key,
      params: { ...(known?.params ?? {}), ...(f.params ?? {}) },
      step: known?.step ?? STEP_FOR[f.skill] ?? "measure",
      stillIn: true,
    });
  }
  return [...byRule.values()].sort(
    (a, b) =>
      STEPS.indexOf(a.step) - STEPS.indexOf(b.step) || Number(b.stillIn) - Number(a.stillIn),
  );
}

function runOf(experiment: string, attempt: Attempt, events: LabEvent[], n: number): Run {
  const source = REVIEW_SOURCES[experiment]!;
  const { results, findings } = source(attempt, events);
  const state = replay(coachProjection, attempt, events);
  return {
    attempt,
    events,
    n,
    results,
    mistakes: mistakesOf(attempt, events, findings),
    feedbackRead: state.feedbackRead,
    readings: state.readings,
    analysed: state.completed.includes("analyse"),
  };
}

export function PracticalReviewScreen({
  experiment,
  practical,
  watch,
}: {
  experiment: string;
  practical: string;
  /** This practical's Watch both pictures (watch-<practical>.tsx), where it has them. */
  watch?: WatchFor;
}) {
  const [watching, setWatching] = useState<{
    title: string;
    pair: NonNullable<ReturnType<WatchFor>>;
  }>();
  const router = useRouter();
  const [runs, setRuns] = useState<Run[]>();
  const [chosen, setChosen] = useState<string>();
  const [toast, setToast] = useState<string>();
  const back = `/lab/${experiment}`;

  const load = useCallback(async () => {
    const all = await listRuns(experiment);
    setRuns(all.map(({ attempt, events }, i) => runOf(experiment, attempt, events, i + 1)));
  }, [experiment]);
  useEffect(() => {
    let cancelled = false;
    void listRuns(experiment).then((all) => {
      if (!cancelled)
        setRuns(all.map(({ attempt, events }, i) => runOf(experiment, attempt, events, i + 1)));
    });
    return () => {
      cancelled = true;
    };
  }, [experiment]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(undefined), 6000);
    return () => clearTimeout(id);
  }, [toast]);
  const current = useMemo(() => currentRunId(experiment), [experiment]);

  if (!runs) return <LogoLoader fullScreen label={t("lab.loading")} />;
  const run =
    runs.find((r) => r.attempt.id === chosen) ??
    runs.find((r) => r.attempt.id === current) ??
    runs.at(-1);
  if (!run) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-foreground">
        <p>{t("review.any.notYet")}</p>
        <Link href={back} className="underline">
          {t("review.back")}
        </Link>
      </main>
    );
  }

  const shown = shownSteps(experiment);
  const redoable = redoableSteps(run.events).filter((s) => shown.includes(s));

  const markRead = async () => {
    const news: NewEvent[] = [];
    let state = replay(coachProjection, run.attempt, run.events);
    for (const c of [{ type: "read-feedback" }, { type: "reveal-accepted-value" }] as Command[]) {
      const d = decide(state, c);
      if (!d.ok) break;
      news.push(...d.events);
      state = d.events.reduce(
        (s, e) =>
          coachProjection.apply(s, { ...e, id: "", attemptId: "", seq: 0, device: "", at: 0 }),
        state,
      );
    }
    if (news.length) await appendTo(run.attempt.id, news);
    await load();
    setToast(t("review.any.opened"));
  };
  const redo = async (from: Step) => {
    const started = await startRun(run.attempt, run.events, from);
    if (started) router.push(back);
  };

  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
        <div className="flex flex-col border border-border bg-surface px-3.5 py-2">
          <span className="font-semibold">{practical}</span>
          <span className="font-mono text-xs text-muted-foreground">{t("review.title")}</span>
        </div>
        {runs.length > 1 && (
          <div role="group" aria-label={t("review.runGroup")} className="flex gap-1">
            {runs.map((r) => (
              <Button
                key={r.attempt.id}
                variant="outline"
                size="sm"
                aria-pressed={r === run}
                className={cn(r === run && "border-foreground")}
                onClick={() => setChosen(r.attempt.id)}
              >
                {t("review.run", { n: r.n })}
              </Button>
            ))}
          </div>
        )}
        <span className="flex-1" />
        <Link href={back} className="text-sm text-accent-text underline">
          {t("review.back")}
        </Link>
      </header>

      <section className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-5 md:px-6">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            {practical} › {t("review.title")} · {t("review.run", { n: run.n })}
          </span>
          <h1 className="font-display text-2xl leading-tight font-bold">
            {t("review.any.mistakes")}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {run.results.map((r) => (
            <ResultTile key={r.id} result={r} revealed={run.feedbackRead} />
          ))}
        </div>

        <LessonReview experiment={experiment} attempt={run.attempt} events={run.events} />

        {run.mistakes.length === 0 ? (
          <p className="border border-border bg-surface px-4 py-3 text-soft">{t("review.clean")}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {run.mistakes.map((m) => {
              const place = stepPlace(experiment, m.step);
              const from = redoable.includes(m.step) ? m.step : undefined;
              return (
                <li
                  key={m.rule}
                  className={cn(
                    "flex flex-col gap-2 border px-4 py-3",
                    m.stillIn ? "border-warn bg-warn-wash" : "border-border bg-background",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">
                      {t("review.step", { n: place.n, step: stepName(m.step) })}
                    </span>
                    <span
                      className={cn(
                        "border px-1.5 py-px",
                        m.stillIn ? "border-warn text-warn" : "border-ok text-ok",
                      )}
                    >
                      {m.stillIn ? t("review.stillIn") : t("review.putRight")}
                    </span>
                  </div>
                  <b className="font-semibold">{msg(`${m.key}.title`, m.params)}</b>
                  <span className="text-sm text-soft">{msg(`${m.key}.detail`, m.params)}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("review.any.effectLabel")}:{" "}
                    {m.stillIn ? msg(`review.any.effect.${m.skill}`) : t("review.any.effect.none")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {m.stillIn && from && (
                      <Button variant="outline" size="sm" onClick={() => void redo(from)}>
                        {t("review.redo", { step: stepName(from) })}
                      </Button>
                    )}
                    {m.stillIn &&
                      (() => {
                        const pair = watch?.(m, run.readings);
                        // A mistake the bench cannot show gets no button, never a placeholder.
                        return pair ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setWatching({ title: msg(`${m.key}.title`, m.params), pair })
                            }
                          >
                            {t("review.any.watch")}
                          </Button>
                        ) : null;
                      })()}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {run.analysed && !run.feedbackRead && (
            <Button className="font-semibold" onClick={() => void markRead()}>
              {t("review.read")}
            </Button>
          )}
          {!run.analysed && (
            <span className="text-sm text-muted-foreground">{t("review.readFirst")}</span>
          )}
          <Link href={`/lab/${experiment}/fix`} className="text-sm text-accent-text underline">
            {t("review.any.practise")}
          </Link>
        </div>
      </section>

      {watching && (
        <WatchPair
          open
          onOpenChange={(open) => !open && setWatching(undefined)}
          title={watching.title}
          pair={watching.pair}
        />
      )}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 border border-border bg-surface px-4 py-3 text-sm"
        >
          {toast}
        </div>
      )}
    </main>
  );
}

function ResultTile({ result: r, revealed }: { result: ReviewResult; revealed: boolean }) {
  const off =
    r.marked && r.value !== undefined && revealed
      ? signed((r.value / r.marked.value - 1) * 100)
      : undefined;
  return (
    <div className="flex flex-col gap-1 border border-border bg-surface px-3.5 py-3">
      <span className="text-xs text-muted-foreground">{msg(`review.any.label.${r.id}`)}</span>
      <span className="font-mono text-xl">{r.text ?? "–"}</span>
      {!r.text && <span className="text-xs text-muted-foreground">{t("review.any.notYet")}</span>}
      {r.marked ? (
        revealed ? (
          <span className="text-xs text-soft">
            {t("review.any.marked")}: <span className="font-mono">{r.marked.text}</span>
            {off && ` · ${t("review.any.off", { percent: off })}`}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{t("review.any.markedHidden")}</span>
        )
      ) : (
        <span className="text-xs text-muted-foreground">{t("review.any.unmarked")}</span>
      )}
    </div>
  );
}
