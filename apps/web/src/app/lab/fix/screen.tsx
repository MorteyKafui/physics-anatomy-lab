"use client";
// Fix the experiment (design/mockups/FixExperiment.dc.html, approved 17 December 2026): the same
// screen for every practical. The questions, their numbers and the verdict on each cause come from
// packages/experiments; this screen only lays them out. Nothing is saved or sent: it is practice.
import type { Step } from "@pa/engine";
import { fixQuestionsFor, resultOf, shown, type FixQuestion, type FixTile } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/fix";
import { cn } from "@pa/ui";
import { Button, buttonVariants } from "@pa/ui/components/button";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";

import { benchShapeOf } from "../bench-shapes";
import { stepPlace } from "../lab-steps";
import { msg } from "../message";
// The bench is drawn in the browser, not in the page's HTML: the service worker keeps every page
// for offline use, and six pages each carrying a whole Anatomy bench would push the offline pack
// past its budget (ADR 0051).
const FixFigure = dynamic(() => import("./figure").then((m) => m.FixFigure), {
  ssr: false,
  loading: () => null,
});

/** The two lens practicals share their causes' words, and each heat practical has its own. */
const CAUSE_GROUP: Record<string, string> = {
  "simple-pendulum": "simple-pendulum",
  "ohms-law": "ohms-law",
  "converging-lens": "lens",
  "converging-lens-pins": "lens",
  "method-of-mixtures": "water",
  "method-of-mixtures-solid": "solid",
};

const withUnit = (tile: FixTile) => `${shown(tile)} ${tile.unit}`;

export function FixScreen({ experiment, practical }: { experiment: string; practical: string }) {
  const questions = useMemo(() => fixQuestionsFor(experiment), [experiment]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | undefined>();
  const [tried, setTried] = useState<readonly string[]>([]);
  const [finished, setFinished] = useState(false);
  const back = `/lab/${experiment}`;

  if (!questions.length) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-foreground">
        <p>{t("fix.none")}</p>
        <Link href={back} className="underline">
          {t("fix.back")}
        </Link>
      </main>
    );
  }

  const q = questions[index]!;
  const shape = benchShapeOf(experiment);
  const group = CAUSE_GROUP[experiment] ?? experiment;
  const choice = q.choices.find((c) => c.cause === picked);
  const solved = tried.includes(q.answer);
  const last = index === questions.length - 1;

  const pick = (cause: string) => {
    setPicked(cause);
    setTried((was) => (was.includes(cause) ? was : [...was, cause]));
  };
  const next = () => {
    if (last) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setPicked(undefined);
    setTried([]);
  };
  const again = () => {
    setIndex(0);
    setPicked(undefined);
    setTried([]);
    setFinished(false);
  };

  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
        <div className="flex flex-col border border-border bg-surface px-3.5 py-2">
          <span className="font-semibold">{practical}</span>
          <span className="font-mono text-xs text-muted-foreground">{t("fix.title")}</span>
        </div>
        <span className="flex-1" />
        <Link href={back} className="py-2 text-sm text-accent-text underline">
          {t("fix.back")}
        </Link>
      </header>

      {finished ? (
        <Finished onAgain={again} back={back} />
      ) : (
        <div className="flex flex-1 flex-wrap">
          <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-4 p-5 md:px-6">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                {t("fix.where", { n: index + 1, of: questions.length })}
              </span>
              <h1 className="font-display text-2xl leading-tight font-bold">
                {msg(`fix.q.${q.id}.title`)}
              </h1>
              <p className="text-soft">{story(q)}</p>
            </div>
            <Tiles experiment={experiment} question={q} shownTiles={choiceTiles(q, choice)} />
            <figure className="border border-border bg-surface p-2.5">
              {/* The figure's own size before it has loaded, so the causes under it stay put. */}
              <div
                className="max-h-[46dvh] w-full"
                style={{ aspectRatio: `${shape.width} / ${shape.height}` }}
              >
                <FixFigure
                  experiment={experiment}
                  tiles={choiceTiles(q, choice)}
                  cause={choice?.cause}
                  label={msg(`fix.q.${q.id}.title`)}
                />
              </div>
            </figure>
          </section>

          <aside
            aria-label={t("fix.ask")}
            className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 border-t border-border bg-surface p-5 md:border-t-0 md:border-l"
          >
            <h2 className="font-display text-lg font-bold">{t("fix.ask")}</h2>
            <p className="text-xs text-muted-foreground">{t("fix.askNote")}</p>
            <div role="group" aria-label={t("fix.causes")} className="flex flex-col gap-2">
              {q.choices.map((c, i) => {
                const was = tried.includes(c.cause);
                return (
                  <button
                    key={c.cause}
                    type="button"
                    aria-pressed={picked === c.cause}
                    onClick={() => pick(c.cause)}
                    className={cn(
                      "flex min-h-12 items-start gap-3 border border-border bg-background px-3.5 py-2.5 text-left text-sm hover:border-[var(--pa-line-strong)]",
                      was && c.verdict === "right" && "border-ok",
                      was && c.verdict !== "right" && "border-warn text-soft",
                    )}
                  >
                    <span className="w-4 shrink-0 font-mono text-muted-foreground">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{msg(`fix.cause.${group}.${c.cause}`)}</span>
                  </button>
                );
              })}
            </div>

            {choice ? (
              <div
                role="status"
                className={cn(
                  "flex flex-col gap-1.5 border bg-background px-4 py-3.5 text-sm",
                  choice.verdict === "right" ? "border-ok" : "border-warn bg-warn-wash",
                )}
              >
                <span className="font-semibold">
                  {msg(`fix.verdict.${choice.verdict}`, { result: q.result })}
                </span>
                <span>{msg(`fix.why.${group}.${choice.cause}`)}</span>
                {choice.verdict !== "right" && (
                  <span className="text-soft">
                    {t("fix.withCause", {
                      result: q.result,
                      value: withUnit(resultOf(choice.tiles, q.result)),
                    })}
                  </span>
                )}
                <span className="text-xs text-ok">
                  {t("fix.precaution", { text: msg(`fix.rule.${group}.${choice.cause}`) })}
                </span>
              </div>
            ) : (
              <p className="border border-border bg-background px-4 py-3 text-xs text-soft">
                {t("fix.noMarks")}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" disabled={!picked} onClick={() => setPicked(undefined)}>
                {t("fix.undo")}
              </Button>
              {solved && (
                <Button className="font-semibold" onClick={next}>
                  {last ? t("fix.finish") : t("fix.next")}
                </Button>
              )}
              <span className="flex-1" />
              {tried.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {tried.length === 1
                    ? t("fix.tried.one")
                    : t("fix.tried.many", { n: tried.length })}
                </span>
              )}
            </div>
            {solved && <SeeIt experiment={experiment} step={answerStep(q)} />}
          </aside>
        </div>
      )}
    </main>
  );
}

/** The tiles to show: the student's, or, once a cause is picked, the right way's if it is the
 * answer and that cause's numbers if not. */
function choiceTiles(q: FixQuestion, choice: FixQuestion["choices"][number] | undefined) {
  if (!choice) return q.given;
  return choice.verdict === "right" ? q.right : choice.tiles;
}

function answerStep(q: FixQuestion): Step {
  return q.choices.find((c) => c.cause === q.answer)!.step;
}

function story(q: FixQuestion) {
  const given = resultOf(q.given, q.result);
  const right = resultOf(q.right, q.result);
  const length = q.given.find((tile) => tile.id === "length");
  return msg(`fix.q.${q.id}.story`, {
    given: withUnit(given),
    right: withUnit(right),
    ...(length ? { l: withUnit(length) } : {}),
  });
}

function Tiles({
  experiment,
  question: q,
  shownTiles,
}: {
  experiment: string;
  question: FixQuestion;
  shownTiles: readonly FixTile[];
}) {
  const name = msg(`fix.q.${q.id}.name`);
  return (
    <div
      aria-live="polite"
      className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]"
    >
      {shownTiles.map((tile, i) => {
        const before = q.given[i]!;
        const right = q.right[i]!;
        const isResult = tile.id === q.result;
        const changed = shown(tile) !== shown(before);
        const atStart = shownTiles === q.given;
        // The right cause shows the careful reading, in the colour of a right answer.
        const fixed = shownTiles === q.right;
        const offRight = isResult && shown(tile) !== shown(right);
        let note = atStart ? t("fix.tile.student", { name }) : t("fix.tile.same");
        if (!atStart && changed) note = t("fix.tile.was", { value: withUnit(before) });
        // A change too small for the last figure, but a real one (not rounding in the working).
        const moved =
          Math.abs(tile.value - before.value) > 1e-9 * Math.max(1, Math.abs(before.value));
        if (!atStart && !changed && moved) note = t("fix.tile.fine");
        return (
          <div
            key={tile.id}
            className={cn(
              "flex flex-col gap-0.5 border border-border bg-surface px-3 py-2.5",
              atStart && offRight && "border-primary bg-accent-wash",
              !atStart && changed && (fixed ? "border-ok" : "border-warn"),
            )}
          >
            <span className="text-xs text-muted-foreground">
              {msg(`fix.tile.${experiment}.${tile.id}`)}
            </span>
            <span className="font-mono text-xl">{withUnit(tile)}</span>
            <span
              className={cn(
                "text-xs text-muted-foreground",
                !atStart && changed && (fixed ? "text-ok" : "text-warn"),
              )}
            >
              {note}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function SeeIt({ experiment, step }: { experiment: string; step: Step }) {
  const place = stepPlace(step);
  return (
    <Link href={`/lab/${experiment}`} className="text-xs text-accent-text underline">
      {t("fix.seeIt", { n: place.n, step: msg(`lab.steps.${step}`) })}
    </Link>
  );
}

function Finished({ onAgain, back }: { onAgain: () => void; back: string }) {
  return (
    <section className="mx-auto flex max-w-xl flex-1 flex-col justify-center gap-3 p-6">
      <h1 className="font-display text-2xl leading-tight font-bold">{t("fix.done.title")}</h1>
      <p className="text-soft">{t("fix.done.text")}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={back} className={cn(buttonVariants(), "font-semibold")}>
          {t("fix.back")}
        </Link>
        <Button variant="outline" onClick={onAgain}>
          {t("fix.done.again")}
        </Button>
      </div>
    </section>
  );
}
