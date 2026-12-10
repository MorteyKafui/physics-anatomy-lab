"use client";

import { decimalsForResolution } from "@pa/analysis";
import { READING_PLAN, simplePendulum } from "@pa/experiments";
import { t } from "@pa/i18n";
import { METRE_RULE } from "@pa/instruments";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useId, useState } from "react";

import {
  checkRuleReading,
  checkStopwatchReading,
  parallaxShift,
  stopwatchDrillTimes,
  type Eye,
  type RuleCheck,
  type StopwatchCheck,
} from "./logic";

const P = "lab.drill";
const RES = simplePendulum.stopwatch.resolution;
const PLACES = decimalsForResolution(RES);
const TIMES = stopwatchDrillTimes();
const LENGTHS_CM = READING_PLAN.lengths.map((l) => Number((l * 100).toFixed(1)));

/**
 * Practise the skill first (SkillDrill board): before the first reading, a short drill on each
 * instrument the student is about to use, the digital stopwatch and the metre rule. It is not
 * marked, takes about a minute, and can be skipped.
 */
export function SkillDrill({ onDone }: { onDone: () => void }) {
  const [tab, setTab] = useState<"watch" | "rule">("watch");
  return (
    <div className="flex w-full max-w-[1040px] flex-col gap-4" data-skill-drill>
      <div>
        <p className="text-sm text-muted-foreground">{t(`${P}.kicker`)}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.title`)}</h2>
        <p className="text-soft">{t(`${P}.text`)}</p>
      </div>
      <div
        role="tablist"
        aria-label={t(`${P}.title`)}
        className="flex gap-5 border-b border-border"
      >
        {(["watch", "rule"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "-mb-px border-b-2 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring",
              tab === id
                ? "border-primary font-semibold"
                : "border-transparent text-muted-foreground",
            )}
          >
            {t(`${P}.${id}.tab`)}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === "watch" ? <WatchDrill /> : <RuleDrill />}</div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>{t(`${P}.done`)}</Button>
        <Button variant="outline" onClick={onDone}>
          {t(`${P}.skip`)}
        </Button>
      </div>
    </div>
  );
}

/** The feedback card after Check, in the board's warm or calm tone. */
function Feedback({ tone, title, text }: { tone: "ok" | "warn"; title: string; text: string }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-1 border p-3.5",
        tone === "ok" ? "border-ok" : "border-warn bg-warn-wash",
      )}
    >
      <span className="font-semibold">{title}</span>
      <span>{text}</span>
    </div>
  );
}

function WatchDrill() {
  const id = useId();
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<StopwatchCheck>();
  const shown = TIMES[i % TIMES.length]!;
  const reading = shown.toFixed(PLACES);
  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex items-center justify-center border border-border bg-surface p-6">
        {/* The stopwatch's display, as large as the student would hold it. */}
        <div
          aria-label={t(`${P}.watch.displayLabel`)}
          role="img"
          className="border-8 border-[var(--pa-figure-dial-rim)] bg-[var(--pa-figure-lcd)] px-8 py-6 font-mono text-6xl font-semibold tracking-wider text-[var(--pa-figure-lcd-ink)]"
        >
          {reading}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>{t(`${P}.watch.step1`, { leastCount: RES })}</li>
          <li>{t(`${P}.watch.step2`)}</li>
          <li>{t(`${P}.watch.step3`)}</li>
        </ol>
        <label htmlFor={id} className="font-semibold">
          {t(`${P}.watch.ask`)}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={id}
            inputMode="decimal"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setResult(undefined);
            }}
            onKeyDown={(e) =>
              e.key === "Enter" && setResult(checkStopwatchReading(answer, shown, RES))
            }
            className="h-11 w-32 border border-input bg-background px-2 font-mono focus-visible:outline-2 focus-visible:outline-ring"
          />
          <span className="text-muted-foreground">s</span>
          <Button
            variant="outline"
            onClick={() => setResult(checkStopwatchReading(answer, shown, RES))}
          >
            {t(`${P}.check`)}
          </Button>
        </div>
        {result === "right" && (
          <Feedback
            tone="ok"
            title={t(`${P}.watch.right`)}
            text={t(`${P}.watch.rightWhy`, { reading })}
          />
        )}
        {result === "short" && (
          <Feedback
            tone="warn"
            title={t(`${P}.watch.short`)}
            text={t(`${P}.watch.shortWhy`, { leastCount: RES, places: PLACES, reading })}
          />
        )}
        {result === "wrong" && (
          <Feedback tone="warn" title={t(`${P}.watch.wrong`)} text={t(`${P}.watch.wrongWhy`)} />
        )}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setI((n) => n + 1);
              setAnswer("");
              setResult(undefined);
            }}
          >
            {t(`${P}.another`)}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t(`${P}.count`, { n: (i % TIMES.length) + 1, of: TIMES.length })}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{t(`${P}.watch.source`)}</p>
      </div>
    </div>
  );
}

/** A close-up of the rule's face, the thread and the mark at the bob's centre, seen from the eye. */
function RuleFace({ trueCm, eye }: { trueCm: number; eye: Eye }) {
  // 20 px a centimetre, the true reading at the middle; the mark seems to slide with the eye.
  const PX = 20;
  const mid = 160;
  const y = (cm: number) => mid + (cm - trueCm) * PX;
  const mark = y(trueCm + parallaxShift(eye));
  const ticks = [];
  for (let mm = Math.floor((trueCm - 4) * 10); mm <= Math.ceil((trueCm + 4) * 10); mm += 1) {
    const cm = mm / 10;
    const long = mm % 10 === 0 ? 34 : mm % 5 === 0 ? 24 : 14;
    ticks.push(
      <g key={mm}>
        <line
          x1={120}
          x2={120 + long}
          y1={y(cm)}
          y2={y(cm)}
          stroke="var(--pa-figure-ink)"
          strokeWidth={mm % 10 === 0 ? 1.6 : 1}
        />
        {mm % 10 === 0 && (
          <text
            x={162}
            y={y(cm) + 5}
            fontSize={14}
            fontFamily="var(--font-mono, monospace)"
            fill="var(--pa-figure-ink)"
          >
            {cm.toFixed(0)}
          </text>
        )}
      </g>,
    );
  }
  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={t(`${P}.rule.faceLabel`, { eye: t(`${P}.rule.eye.${eye}`) })}
      className="h-auto w-full max-w-sm"
    >
      <rect x={110} y={0} width={90} height={320} fill="var(--pa-figure-wood)" />
      {ticks}
      {/* The thread, in front of the rule, and the mark level with the bob's centre */}
      <line
        x1={250}
        x2={250}
        y1={0}
        y2={mark - 12}
        stroke="var(--pa-figure-thread)"
        strokeWidth={1.4}
      />
      <circle cx={250} cy={mark} r={12} fill="var(--pa-accent-fill)" />
      <line
        x1={100}
        x2={262}
        y1={mark}
        y2={mark}
        stroke="var(--pa-accent-fill)"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
    </svg>
  );
}

function RuleDrill() {
  const id = useId();
  const [i, setI] = useState(0);
  const [eye, setEye] = useState<Eye>("above");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<RuleCheck>();
  const trueCm = LENGTHS_CM[i % LENGTHS_CM.length]!;
  const check = () => setResult(checkRuleReading(answer, trueCm, eye));
  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col items-center gap-3 border border-border bg-[var(--pa-paper)] p-4">
        <RuleFace trueCm={trueCm} eye={eye} />
        <div
          role="group"
          aria-label={t(`${P}.rule.eyeLabel`)}
          className="flex border border-border"
        >
          {(["above", "level", "below"] as const).map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={eye === e}
              onClick={() => {
                setEye(e);
                setResult(undefined);
              }}
              className={cn(
                "px-3 py-2 text-sm text-[var(--pa-on-paper)] focus-visible:outline-2 focus-visible:outline-ring",
                eye === e && "bg-[var(--pa-on-paper)] text-[var(--pa-paper)]",
              )}
            >
              {t(`${P}.rule.eye.${e}`)}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>{t(`${P}.rule.step1`)}</li>
          <li>{t(`${P}.rule.step2`, { leastCount: METRE_RULE.resolution })}</li>
          <li>{t(`${P}.rule.step3`)}</li>
        </ol>
        <label htmlFor={id} className="font-semibold">
          {t(`${P}.rule.ask`)}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={id}
            inputMode="decimal"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setResult(undefined);
            }}
            onKeyDown={(e) => e.key === "Enter" && check()}
            className="h-11 w-32 border border-input bg-background px-2 font-mono focus-visible:outline-2 focus-visible:outline-ring"
          />
          <span className="text-muted-foreground">cm</span>
          <Button variant="outline" onClick={check}>
            {t(`${P}.check`)}
          </Button>
        </div>
        {result === "right" && (
          <Feedback
            tone="ok"
            title={t(`${P}.rule.right`)}
            text={t(`${P}.rule.rightWhy`, { reading: trueCm.toFixed(1) })}
          />
        )}
        {result === "short" && (
          <Feedback
            tone="warn"
            title={t(`${P}.rule.short`)}
            text={t(`${P}.rule.shortWhy`, { reading: trueCm.toFixed(1) })}
          />
        )}
        {result === "parallax" && (
          <Feedback tone="warn" title={t(`${P}.rule.parallax`)} text={t(`${P}.rule.parallaxWhy`)} />
        )}
        {result === "wrong" && (
          <Feedback tone="warn" title={t(`${P}.rule.wrong`)} text={t(`${P}.rule.wrongWhy`)} />
        )}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setI((n) => n + 1);
              setEye("above");
              setAnswer("");
              setResult(undefined);
            }}
          >
            {t(`${P}.another`)}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t(`${P}.count`, { n: (i % LENGTHS_CM.length) + 1, of: LENGTHS_CM.length })}
          </span>
        </div>
      </div>
    </div>
  );
}
