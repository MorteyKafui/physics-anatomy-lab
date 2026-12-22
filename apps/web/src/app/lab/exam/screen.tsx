"use client";

import { decideExam, examProjection, replay, type Step } from "@pa/engine";
import { examClock } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/exam";
import { cn, Logo, LogoLoader } from "@pa/ui";
import { Button, buttonVariants } from "@pa/ui/components/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  appendTo,
  backToPractice,
  listRuns,
  startExam,
  useAttempt,
  type AttemptHandle,
} from "../use-attempt";

import { mmss } from "./bar";
import { Hour } from "./hour";
import type { ExamPaper } from "./paper";
import { PAPERS } from "./papers";
import { Question } from "./question";
import { Script, Sittings } from "./script";
import { sittingOf, type Sitting } from "./sitting";

/** Another experiment's exam: every one has its own, one press away. */
export interface ExamLink {
  id: string;
  name: string;
  topic: string;
}

/**
 * Exam mode's page for one experiment (redesign board `exam.html`, ADR 0060): the question and the
 * rules before the clock starts; after the hand-in the marked script, part (b) beside its model
 * answers, and every earlier sitting.
 */
export function ExamScreen({ id, exams }: { id: string; exams: readonly ExamLink[] }) {
  const handle = useAttempt(id);
  const [paper, setPaper] = useState<ExamPaper>();
  useEffect(() => {
    let live = true;
    void PAPERS[id]!().then((m) => live && setPaper(m.paper));
    return () => {
      live = false;
    };
  }, [id]);
  if (!handle || !paper) return <LogoLoader of={id} fullScreen label={t("lab.loading")} />;
  return <Exam paper={paper} handle={handle} exams={exams} />;
}

function Exam({
  paper,
  handle,
  exams,
}: {
  paper: ExamPaper;
  handle: AttemptHandle;
  exams: readonly ExamLink[];
}) {
  const router = useRouter();
  const { attempt, events } = handle;
  const [now, setNow] = useState(() => Date.now());
  // The question again, over a marked script: sitting the exam another time.
  const [again, setAgain] = useState(false);
  const exam = useMemo(() => replay(examProjection, attempt, events), [attempt, events]);

  // Every sitting on this device, newest first, and the one whose script is shown.
  const [sittings, setSittings] = useState<Sitting[]>([]);
  const [picked, setPicked] = useState<string>();
  const [changed, setChanged] = useState(0);
  useEffect(() => {
    let live = true;
    void listRuns(paper.id).then((runs) => {
      if (live) setSittings(runs.flatMap((r) => sittingOf(paper, r) ?? []).reverse());
    });
    return () => {
      live = false;
    };
  }, [paper, exam.handedInAt, changed]);

  // The clock runs here as it does in the lab: it counts down, and at the end of the hour it hands
  // the script in, whichever page the candidate is on.
  const startedAt = attempt.mode === "exam" && !exam.handedInAt ? exam.startedAt : undefined;
  useEffect(() => {
    if (startedAt === undefined) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  const over = startedAt !== undefined && examClock(startedAt, now).over;
  const handingIn = useRef(false);
  useEffect(() => {
    if (!over || handingIn.current) return;
    handingIn.current = true;
    const d = decideExam(attempt.mode, exam, { type: "hand-in", auto: true });
    if (d.ok) void handle.record(d.events);
  }, [over, handle, exam, attempt.mode]);

  const own = useMemo(() => sittingOf(paper, { attempt, events }), [paper, attempt, events]);
  const shown = (picked && sittings.find((s) => s.attempt.id === picked)) || own;

  /** Whether they had a part (b) answer: kept with that sitting, never in its marks. */
  const markPartB = async (sitting: Sitting, question: string, had: boolean) => {
    const current = sitting.attempt.id === attempt.id;
    const run = current
      ? { attempt, events }
      : (await listRuns(paper.id)).find((r) => r.attempt.id === sitting.attempt.id);
    if (!run) return;
    const state = replay(examProjection, run.attempt, run.events);
    const d = decideExam("exam", state, { type: "mark-part-b", question, had });
    if (!d.ok) return;
    if (current) await handle.record(d.events);
    else await appendTo(run.attempt.id, d.events);
    setChanged((n) => n + 1);
  };

  const begin = async () => {
    await startExam(paper.id);
    router.push(`/lab/${paper.id}`);
  };
  const practise = async (step?: Step) => {
    await backToPractice(paper.id);
    router.push(`/lab/${paper.id}${step ? `?step=${step}` : ""}`);
  };

  const history = sittings.length > 0 && (
    <Sittings
      sittings={sittings}
      shown={again ? undefined : shown?.attempt.id}
      onSee={(s) => {
        setPicked(s.attempt.id);
        setAgain(false);
        window.scrollTo(0, 0);
      }}
    />
  );
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <ExamHeader title={paper.title} />
      {startedAt !== undefined ? (
        <main className="flex flex-col items-start gap-4 px-5 py-10 md:px-10">
          <p className="m-0 text-xl">
            {t("exam.running", { left: mmss(examClock(startedAt, now).left) })}
          </p>
          <Link
            href={`/lab/${paper.id}`}
            className={cn(buttonVariants(), "min-h-12 px-5 text-base")}
          >
            {t("exam.backToExam")}
          </Link>
        </main>
      ) : shown && !again ? (
        <Script
          key={shown.attempt.id}
          paper={paper}
          sitting={shown}
          onMark={(question, had) => void markPartB(shown, question, had)}
          onAgain={() => {
            setAgain(true);
            window.scrollTo(0, 0);
          }}
          onPractise={(step) => void practise(step)}
          review={shown === own ? `/lab/${paper.id}/review` : undefined}
        >
          {history}
        </Script>
      ) : (
        <main className="flex flex-1 flex-col">
          <Picker exams={exams} current={paper.id} />
          <div className="grid flex-1 lg:grid-cols-2">
            <section
              data-theme="site"
              aria-label={paper.question.meta}
              className="flex flex-col gap-5 bg-surface px-5 py-8 text-foreground md:px-10 xl:px-16 xl:py-14"
            >
              <Question paper={paper} large />
            </section>
            <div className="flex flex-col justify-center gap-7 px-5 py-9 max-lg:order-first md:px-10 xl:px-16">
              <h2 className="m-0 font-display text-[clamp(38px,4.6vw,68px)] leading-none font-bold tracking-[-0.03em]">
                {t("exam.rules.title")}
              </h2>
              <Hour />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  className="min-h-14 px-7 text-lg font-semibold"
                  onClick={() => void begin()}
                >
                  {t("exam.start")}
                </Button>
                {shown ? (
                  <Button
                    variant="outline"
                    className="min-h-14 px-5 text-base"
                    onClick={() => setAgain(false)}
                  >
                    {t("exam.backToScript")}
                  </Button>
                ) : (
                  <Link
                    href={`/lab/${paper.id}`}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "min-h-14 px-5 text-base",
                    )}
                  >
                    {t("exam.back")}
                  </Link>
                )}
              </div>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[17px] text-soft">
                {(["question", "off", "clock", "safe"] as const).map((r) => (
                  <li key={r}>{t(`exam.rules.${r}`)}</li>
                ))}
              </ul>
              {history}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

const navLink =
  "flex items-center px-3.5 text-sm font-medium text-soft hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-sm:px-2.5";

/** The exam's own bar: home, the site's three places, and which exam this is. */
function ExamHeader({ title }: { title: string }) {
  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-stretch border-b border-border bg-[var(--pa-ink-900)]">
      <Link
        prefetch={false}
        href="/"
        aria-label={t("lab.rail.home")}
        className="flex w-14 items-center justify-center hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:w-16"
      >
        <Logo size={26} />
      </Link>
      <nav aria-label={t("exam.nav")} className="flex h-14 items-stretch">
        <Link prefetch={false} href="/experiments" className={navLink}>
          {t("exam.nav.experiments")}
        </Link>
        <Link prefetch={false} href="/simulations" className={navLink}>
          {t("exam.nav.simulations")}
        </Link>
        <Link
          prefetch={false}
          href="/exam"
          aria-current="true"
          className={cn(navLink, "text-foreground shadow-[inset_0_-3px_0_var(--primary)]")}
        >
          {t("exam.page.title")}
        </Link>
      </nav>
      <h1 className="m-0 flex min-w-0 items-center truncate px-4 text-sm font-semibold max-md:sr-only md:ml-auto md:pr-6">
        {title}
      </h1>
    </header>
  );
}

/** Every exam in one row that slides, so it holds as many as there are experiments. */
function Picker({ exams, current }: { exams: readonly ExamLink[]; current: string }) {
  const now = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = now.current;
    const row = el?.closest("ul");
    if (el && row) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2 });
  }, []);
  return (
    <nav aria-label={t("exam.pick")} className="border-b border-border bg-[var(--pa-ink-900)]">
      <ul className="relative m-0 flex list-none gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:thin] md:px-10 xl:px-16">
        {exams.map((e) => (
          <li key={e.id} className="shrink-0">
            <Link
              ref={e.id === current ? now : undefined}
              prefetch={false}
              href={`/lab/${e.id}/exam`}
              aria-current={e.id === current ? "page" : undefined}
              className="flex min-h-11 items-center gap-2.5 border border-input px-3.5 text-sm font-medium hover:bg-raised focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background"
            >
              <span
                aria-hidden
                className="size-2.5"
                style={{ background: `var(--pa-topic-${e.topic})` }}
              />
              {e.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
