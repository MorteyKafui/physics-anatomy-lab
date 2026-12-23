"use client";

import { checkDialReading, type DialCheck } from "@pa/experiments";
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useId, useState, type ReactNode } from "react";

/**
 * Practising a reading before the first real one (SkillDrill board), as every experiment but the
 * pendulum does it: a scale or a dial close up at readings this bench will really give, read to
 * its least count. Not marked; about a minute; it can be skipped.
 */
export function DrillFrame({
  title,
  text,
  onDone,
  children,
}: {
  title: string;
  text: string;
  onDone: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-4" data-skill-drill>
      <div>
        <p className="text-sm text-muted-foreground">{t("lab.drill.kicker")}</p>
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        <p className="text-soft">{text}</p>
      </div>
      {children}
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>{t("lab.drill.done")}</Button>
        <Button variant="outline" onClick={onDone}>
          {t("lab.drill.skip")}
        </Button>
      </div>
    </div>
  );
}

type Result = DialCheck | "parallax";

/** The reading on show, the answer typed for it, and what was said about that answer. */
export function useDial(values: readonly number[], least: number) {
  const [n, setN] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result>();
  const shown = values[n % values.length]!;
  return {
    shown,
    count: t("lab.drill.count", { n: (n % values.length) + 1, of: values.length }),
    answer,
    result,
    /** What was said no longer holds: the answer or the eye has changed. */
    unsay: () => setResult(undefined),
    type(text: string) {
      setAnswer(text);
      setResult(undefined);
    },
    /** Only a reading taken square on counts: from anywhere else it is out by parallax. */
    check: (squareOn = true) =>
      setResult(squareOn ? checkDialReading(answer, shown, least) : "parallax"),
    next() {
      setN((v) => v + 1);
      setAnswer("");
      setResult(undefined);
    },
  };
}

/** Where the eye looks from: three buttons under the scale. */
export function EyeButtons<Eye extends string>({
  label,
  eyes,
  eye,
  name,
  onEye,
}: {
  label: string;
  eyes: readonly Eye[];
  eye: Eye;
  name: (eye: Eye) => string;
  onEye: (eye: Eye) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex border border-border">
      {eyes.map((e) => (
        <button
          key={e}
          type="button"
          aria-pressed={eye === e}
          onClick={() => onEye(e)}
          className={cn(
            "px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring",
            eye === e && "bg-foreground text-background",
          )}
        >
          {name(e)}
        </button>
      ))}
    </div>
  );
}

/** Beside the scale: the steps, the question, the answer and what it was. */
export function DialQuestion({
  dial,
  steps,
  ask,
  unit,
  said,
  onCheck,
  onNext,
}: {
  dial: ReturnType<typeof useDial>;
  steps: readonly string[];
  ask: string;
  unit: string;
  said: (result: Exclude<Result, "empty">) => { title: string; text: string };
  onCheck: () => void;
  onNext: () => void;
}) {
  const id = useId();
  const { result } = dial;
  const words = result && result !== "empty" ? said(result) : undefined;
  return (
    <div className="flex flex-col gap-3">
      <span className="font-mono text-xs text-muted-foreground">{dial.count}</span>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-soft">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <label htmlFor={id} className="text-sm">
        {ask}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          inputMode="decimal"
          value={dial.answer}
          onChange={(e) => dial.type(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onCheck()}
          className="h-9 w-28 border border-input bg-background px-2 text-right font-mono focus-visible:outline-2 focus-visible:outline-ring"
        />
        <span className="font-mono text-sm text-muted-foreground">{unit}</span>
        <Button variant="outline" onClick={onCheck}>
          {t("lab.drill.check")}
        </Button>
      </div>
      {words && (
        <>
          <div
            role="status"
            className={cn(
              "flex flex-col gap-1 border p-3 text-sm",
              result === "right" ? "border-ok" : "border-warn bg-warn-wash",
            )}
          >
            <span className="font-semibold">{words.title}</span>
            <span>{words.text}</span>
          </div>
          <Button variant="outline" className="self-start" onClick={onNext}>
            {t("lab.drill.another")}
          </Button>
        </>
      )}
    </div>
  );
}
