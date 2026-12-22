"use client";

import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/introduction/shell";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { ChevronDownIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { PreciseControl } from "../precise-control";
import { useClockTime, type BenchClock } from "../use-bench-clock";

import { partAt, type Introduction, type Values } from "./types";

/** The four parts of every Introduction, in order (LabRoom board, ADR 0057). */
export const BEATS = ["ask", "try", "parts", "plan"] as const;
/** The steps the plan names. The rest of the lab's steps are the student's own words. */
const PLAN = ["build", "measure", "tabulate", "plot", "analyse", "report"] as const;

/** An experiment's own words. `messages.test.ts` holds each of the six to the same list of them. */
const own = (intro: Introduction, key: string, params = {}) =>
  t(`intro.${intro.id}.${key}` as MessageKey, { ...intro.numbers, ...params });

export interface IntroState {
  /** Which of the four parts is open. */
  readonly beat: number;
  /** The part chosen in "What is on your bench". */
  readonly part: string | undefined;
  readonly values: Values;
  /** The bench's clock when the run began. */
  readonly ranAt: number | undefined;
  /** The run has gone all the way: it stands at its end, and nothing moves. */
  readonly over: boolean;
}

export const startOf = (intro: Introduction, beat: number): IntroState => ({
  beat,
  part: undefined,
  values: Object.fromEntries(intro.controls.map((c) => [c.id, c.start])),
  ranAt: undefined,
  over: false,
});

type Shared = {
  intro: Introduction;
  state: IntroState;
  set: (change: Partial<IntroState>) => void;
  clock: BenchClock;
  /** Sitting the exam: the question alone, with nothing explained. */
  exam: boolean;
};

const chosen = ({ intro, state, exam }: Pick<Shared, "intro" | "state" | "exam">) =>
  !exam && BEATS[state.beat] === "parts"
    ? (intro.parts.find((p) => p.id === state.part) ?? intro.parts[0])
    : undefined;

/** How long the run has gone on, in the experiment's own seconds. */
export const ranFor = ({ intro, state }: Pick<Shared, "intro" | "state">, time: number) =>
  state.ranAt === undefined || !intro.run
    ? undefined
    : state.over
      ? intro.run.lasts(state.values)
      : (time - state.ranAt) * intro.run.speed;

/** The bench on the stage: it moves in "try it", and lights the part chosen in "on your bench". */
export function IntroStage(props: Shared) {
  const { intro, state, set, clock } = props;
  const time = useClockTime(clock);
  const part = chosen(props);
  const ran = ranFor(props, time);
  const label = part
    ? t("intro.parts.benchAlt", { part: part.name })
    : props.exam
      ? t("intro.stage")
      : own(intro, "bench", intro.read(state.values, ran).params);
  return (
    <div
      className="contents"
      // A press on the bench chooses the part there. Every part is also a button in the guide.
      onClick={(e) => {
        const id = part && partAt(e, intro.parts);
        if (id) set({ part: id });
      }}
    >
      <intro.Bench
        values={state.values}
        time={time}
        ran={ran}
        part={part}
        quiet={part !== undefined || props.exam}
        label={label}
      />
    </div>
  );
}

const Facts = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-col gap-3 border-t border-border pt-3.5 text-sm [&_dd]:text-soft [&_dt]:font-semibold">
    {children}
  </dl>
);

const Title = ({ children }: { children: ReactNode }) => (
  <h2
    tabIndex={-1}
    data-intro-title
    className="font-display text-2xl leading-tight font-bold outline-none"
  >
    {children}
  </h2>
);

function Ask({ intro }: Shared) {
  return (
    <>
      <Title>{own(intro, "ask.title")}</Title>
      <p className="text-base text-soft">{own(intro, "ask.text")}</p>
      <p className="text-base text-soft">{own(intro, "ask.do")}</p>
      <Facts>
        <div>
          <dt>{t("intro.matters")}</dt>
          <dd>{own(intro, "ask.matters")}</dd>
        </div>
        <div>
          <dt>{t("intro.know")}</dt>
          <dd>{own(intro, "ask.know")}</dd>
        </div>
      </Facts>
    </>
  );
}

/** What the instruments show now, and the line that says what it means. */
function Reading(props: Shared) {
  const { intro, state, clock } = props;
  const time = useClockTime(clock);
  const now = intro.read(state.values, ranFor(props, time));
  return (
    <>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 border border-border bg-background p-3.5">
        {now.shown.map(({ id, value, unit }) => (
          <div key={id} data-intro-reading={id} className="flex flex-col">
            <dt className="text-sm text-muted-foreground">{own(intro, `try.${id}`)}</dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums">
              {value}
              {unit && <span className="ml-1.5 text-sm font-normal text-soft">{unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <p
        role="status"
        data-intro-note={now.note}
        // A line that never changes is part of the text; one that answers the student stands out.
        className={cn(
          "m-0",
          now.note === "any" ? "text-base text-soft" : "border px-3.5 py-2.5 text-sm",
          now.note !== "any" && (now.good ? "border-ok" : "border-border bg-background"),
        )}
      >
        {own(intro, `try.note.${now.note}`, now.params)}
      </p>
    </>
  );
}

function Try(props: Shared) {
  const { intro, state, set, clock } = props;
  const running = state.ranAt !== undefined;
  return (
    <>
      <Title>{own(intro, "try.title")}</Title>
      <p className="text-base text-soft">{own(intro, "try.text")}</p>
      {intro.controls.map(({ id, unit, min, max, least, fine, coarse }) => (
        <PreciseControl
          key={id}
          {...{ unit, min, max, fine, coarse }}
          label={own(intro, `try.${id}`)}
          value={state.values[id]!}
          leastCount={least}
          disabled={running}
          onChange={(v) => set({ values: { ...state.values, [id]: v } })}
        />
      ))}
      {intro.run && (
        <div className="flex flex-col gap-1.5">
          <Button
            variant={running ? "outline" : "default"}
            className="self-start"
            onClick={() => {
              if (running) return set({ ranAt: undefined, over: false });
              // Asked for, so it plays even where motion is off until then.
              clock.setPlaying(true);
              set({ ranAt: clock.now(), over: false });
            }}
          >
            {own(intro, running ? "try.again" : "try.run")}
          </Button>
          <span className="text-xs text-muted-foreground">{own(intro, "try.speed")}</span>
        </div>
      )}
      <Reading {...props} />
      <p className="text-sm text-soft">{own(intro, "try.more")}</p>
    </>
  );
}

function Parts(props: Shared) {
  const { intro, set } = props;
  const part = chosen(props)!;
  const [apart, setApart] = useState<string>();
  return (
    <>
      <Title>{t("intro.parts.title")}</Title>
      <p className="text-base text-soft">{t("intro.parts.text")}</p>
      <div role="group" aria-label={t("intro.parts.list")} className="grid grid-cols-2 gap-1.5">
        {intro.parts.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p === part}
            onClick={() => set({ part: p.id })}
            className={cn(
              "flex min-h-11 items-center gap-2 border px-2.5 py-1.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring",
              p === part ? "border-primary bg-raised" : "border-border bg-background",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center font-mono text-xs",
                p === part ? "bg-primary text-primary-foreground" : "bg-raised",
              )}
            >
              {p.letter}
            </span>
            {p.name}
          </button>
        ))}
      </div>
      <section aria-label={part.name} className="flex flex-col gap-3">
        <div className="relative flex h-40 items-center justify-center border border-border bg-background p-2">
          <intro.Look
            part={part.id}
            apart={apart === part.id}
            label={part.name}
            className="max-h-full! w-full!"
          />
          <Button
            variant="outline"
            size="sm"
            className="absolute right-2 bottom-2"
            aria-pressed={apart === part.id}
            onClick={() => setApart(apart === part.id ? undefined : part.id)}
          >
            {t("intro.parts.apart")}
          </Button>
        </div>
        <Facts>
          <div>
            <dt>{t("intro.parts.for")}</dt>
            <dd>{part.what}</dd>
          </div>
          <div>
            <dt>{t("intro.parts.handle")}</dt>
            <dd>{part.handle}</dd>
          </div>
          {part.least && (
            <div>
              <dt>{t("intro.parts.least")}</dt>
              <dd>{part.least}</dd>
            </div>
          )}
        </Facts>
        <details className="group border border-border bg-background text-sm">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 font-semibold focus-visible:outline-2 focus-visible:outline-ring">
            {t("intro.parts.diagram")}
            <ChevronDownIcon
              aria-hidden
              className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="flex flex-col gap-3 px-3.5 pb-3.5">
            <p className="text-soft">{part.symbol}</p>
            {intro.Diagram && <intro.Diagram part={part.id} />}
          </div>
        </details>
      </section>
    </>
  );
}

function Plan({ intro }: Shared) {
  return (
    <>
      <Title>{t("intro.plan.title")}</Title>
      <ol className="flex flex-col border-t border-border">
        {PLAN.map((step) => (
          <li
            key={step}
            className="grid grid-cols-[6rem_1fr] gap-3 border-b border-border py-2.5 text-sm"
          >
            <b className="font-semibold">{t(`lab.steps.${step}`)}</b>
            <span className="text-soft">{own(intro, `plan.${step}`)}</span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-soft">
        {t("intro.plan.exam")}{" "}
        <Link
          prefetch={false}
          href={`/lab/${intro.id}/exam`}
          className="font-semibold text-foreground underline underline-offset-2"
        >
          {t("intro.plan.examLink")}
        </Link>{" "}
        {t("intro.plan.examText")}
      </p>
      <Facts>
        <div>
          <dt>{t("intro.words")}</dt>
          {intro.words.map((w) => (
            <dd key={w} className="mt-1">
              <b className="font-semibold text-foreground">{own(intro, `word.${w}`)}</b>:{" "}
              {own(intro, `word.${w}.means`)}
            </dd>
          ))}
        </div>
      </Facts>
    </>
  );
}

/** In an exam the question is all there is: no explanation, no numbers to try. */
function Question({ intro }: Shared) {
  const P = `experiments.${intro.id}.question`;
  return (
    <>
      <Title>{t(`${P}.title` as MessageKey)}</Title>
      <p className="text-base text-soft">{t(`${P}.text` as MessageKey, intro.numbers)}</p>
      <p className="text-sm text-soft">{t("intro.exam.text")}</p>
    </>
  );
}

const SHOWN = { ask: Ask, try: Try, parts: Parts, plan: Plan };

/** The Introduction in the guide: one part at a time, with Back and Next. */
export function IntroGuide({ onDone, ...props }: Shared & { onDone: () => void }) {
  const { state, set, exam } = props;
  const box = useRef<HTMLDivElement>(null);
  const beat = exam ? 0 : state.beat;
  const Shown = exam ? Question : SHOWN[BEATS[beat]!];
  const last = exam || beat === BEATS.length - 1;
  // Moving on takes the reader to the new part's heading, and brings it back to the top.
  const was = useRef(beat);
  useEffect(() => {
    if (was.current === beat) return;
    was.current = beat;
    const title = box.current?.querySelector<HTMLElement>("[data-intro-title]");
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: "nearest" });
  }, [beat]);
  return (
    <div
      ref={box}
      data-introduction={exam ? "exam" : BEATS[beat]}
      className="flex flex-col gap-3.5"
    >
      <Shown {...props} />
      <div data-tour="intro" className="flex items-center justify-between gap-3 pt-1">
        {beat > 0 && (
          <Button
            variant="outline"
            onClick={() => set({ beat: beat - 1, ranAt: undefined, over: false })}
          >
            {t("intro.back")}
          </Button>
        )}
        {!exam && (
          <span className="flex flex-1 justify-center gap-1.5">
            <span className="sr-only">{t("intro.part", { n: beat + 1, of: BEATS.length })}</span>
            {BEATS.map((b, i) => (
              <i
                key={b}
                aria-hidden
                className={cn("h-1 w-5", i <= beat ? "bg-primary" : "bg-raised")}
              />
            ))}
          </span>
        )}
        <Button
          onClick={() => (last ? onDone() : set({ beat: beat + 1, ranAt: undefined, over: false }))}
        >
          {last ? t("intro.start") : t("intro.next")}
        </Button>
      </div>
    </div>
  );
}

/** What Read aloud and the spoken coach say at each part. */
export function lineOf(intro: Introduction, beat: number, exam: boolean): string {
  if (exam) return t(`experiments.${intro.id}.question.text` as MessageKey, intro.numbers);
  switch (BEATS[beat]) {
    case "ask":
      return `${own(intro, "ask.title")} ${own(intro, "ask.text")} ${own(intro, "ask.do")}`;
    case "try":
      return `${own(intro, "try.title")}. ${own(intro, "try.text")}`;
    case "parts":
      return `${t("intro.parts.title")}. ${t("intro.parts.text")}`;
    default:
      return `${t("intro.plan.title")}. ${PLAN.map((s) => own(intro, `plan.${s}`)).join(". ")}.`;
  }
}
