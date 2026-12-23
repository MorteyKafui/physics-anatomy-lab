"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/exam";
import { useId } from "react";

import { useReportText } from "../report/use-text";
import type { AttemptHandle } from "../use-attempt";

import { answerKey, type ExamPaper } from "./paper";

const box =
  "w-full resize-y border border-input bg-surface p-3 text-base leading-relaxed text-foreground field-sizing-content focus-visible:outline-2 focus-visible:outline-ring read-only:bg-background";

/** The precautions: one in each box, kept as the lines of the script's precautions. */
function Precautions({ handle, closed }: { handle: AttemptHandle; closed: boolean }) {
  const { text, saved, setText, save } = useReportText(handle, "precautions");
  const lines = text.split("\n");
  // Anything past the second line was written in the report; it stays with the second box.
  const boxes = [lines[0] ?? "", lines.slice(1).join(" ")];
  return (
    <section aria-labelledby="exam-precautions" className="flex flex-col gap-3">
      <h3 id="exam-precautions" className="m-0 text-xl font-bold">
        {t("exam.answers.precautions")}
      </h3>
      <p id="exam-precautions-how" className="m-0 text-soft">
        {t("exam.answers.precautionsHint")}
      </p>
      {boxes.map((value, i) => (
        <textarea
          key={i}
          aria-label={t("exam.answers.precaution", { n: i + 1 })}
          aria-describedby="exam-precautions-how"
          rows={2}
          maxLength={600}
          readOnly={closed}
          value={value}
          onChange={(e) =>
            setText(
              boxes
                .map((b, k) => (k === i ? e.target.value.replace(/\s*\n\s*/g, " ") : b))
                .join("\n"),
            )
          }
          onBlur={() => void save()}
          className={`${box} min-h-16`}
        />
      ))}
      <Saved on={saved} />
    </section>
  );
}

function Answer({
  handle,
  id,
  n,
  q,
  closed,
}: {
  handle: AttemptHandle;
  id: string;
  n: number;
  q: string;
  closed: boolean;
}) {
  const { text, saved, setText, save } = useReportText(handle, answerKey(id));
  const question = useId();
  return (
    <div className="flex flex-col gap-2">
      <p id={question} className="m-0 text-base font-semibold">
        {n}. {q}
      </p>
      <textarea
        aria-label={t("exam.answers.answer", { n })}
        aria-describedby={question}
        rows={3}
        maxLength={2000}
        readOnly={closed}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => void save()}
        className={`${box} min-h-24`}
      />
      <Saved on={saved} />
    </div>
  );
}

const Saved = ({ on }: { on: boolean }) => (
  <span role="status" className="min-h-5 text-sm text-soft">
    {on ? t("exam.answers.saved") : ""}
  </span>
);

/**
 * Where a candidate writes what the bench cannot hold (redesign board, ADR 0060): the two
 * precautions, which are marked, and part (b). Open at any time from the steps, as a script is.
 */
export function ExamAnswers({
  paper,
  handle,
  closed,
}: {
  paper: ExamPaper;
  handle: AttemptHandle;
  /** The script is in: it can be read, not changed. */
  closed: boolean;
}) {
  return (
    <section
      data-theme="site"
      data-exam-answers
      aria-label={t("exam.answers.title")}
      className="relative flex min-w-0 flex-1 flex-col overflow-y-auto bg-background px-4 py-6 text-foreground md:min-h-0 md:px-8 md:py-8"
    >
      <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-7">
        <h2 className="m-0 font-display text-3xl leading-tight font-bold">
          {t("exam.answers.title")}
        </h2>
        {closed && <p className="m-0 text-soft">{t("exam.answers.closed")}</p>}
        <Precautions handle={handle} closed={closed} />
        <section
          aria-labelledby="exam-part-b"
          className="flex flex-col gap-4 border-t border-border pt-6"
        >
          <h3 id="exam-part-b" className="m-0 text-xl font-bold">
            {t("exam.answers.partB")}
          </h3>
          {paper.followUps.map(({ id, q }, i) => (
            <Answer key={id} handle={handle} id={id} n={i + 1} q={q} closed={closed} />
          ))}
        </section>
      </div>
    </section>
  );
}

/** Beside the answer sheet: how it is marked, and how to finish. */
export function AnswersGuide({ closed }: { closed: boolean }) {
  return (
    <>
      <h2 className="m-0 font-display text-2xl leading-tight font-bold">
        {t("exam.answers.title")}
      </h2>
      <p className="m-0 text-soft">{t("exam.answers.guide")}</p>
      {!closed && <p className="m-0 text-soft">{t("exam.answers.handIn")}</p>}
    </>
  );
}
