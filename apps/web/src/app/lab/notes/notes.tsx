"use client";

import { decideReport, replay, reportProjection, type Step } from "@pa/engine";
import { t } from "@pa/i18n";
import "@pa/i18n/notes";
import { Button } from "@pa/ui/components/button";
import { CheckIcon } from "@pa/ui/icons";
import { useEffect, useMemo, useRef, useState } from "react";

import type { AttemptHandle } from "../use-attempt";

import { notesFor } from "./build";
import type { ExperimentNotes, Note } from "./types";

/** A pause in typing this long saves the conclusion, so a closed page loses nothing. */
const SAVE_AFTER_MS = 600;

function NoteCard({ note, onGo }: { note: Note; onGo: (step: Step) => void }) {
  return (
    <section
      data-note={note.id}
      aria-labelledby={`note-${note.id}`}
      className="grid gap-x-7 gap-y-2 border-t border-border pt-5 lg:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div className="flex max-w-[62ch] flex-col gap-1.5">
        <h3 id={`note-${note.id}`} className="text-xl leading-snug font-bold text-balance">
          {note.title}
        </h3>
        {note.text.map((p) => (
          <p key={p} className="text-base text-soft">
            {p}
          </p>
        ))}
        {note.list && (
          <ul className="flex flex-col gap-1 text-base">
            {note.list.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <CheckIcon aria-hidden className="mt-1 size-4 shrink-0 text-ok" />
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>
      {note.figure && (
        <p className="font-mono text-[28px] leading-tight tracking-tight tabular-nums lg:text-right">
          {note.figure}
          {note.small && (
            <span className="block font-sans text-sm tracking-normal text-soft">{note.small}</span>
          )}
        </p>
      )}
      {note.go && (
        <Button
          variant="outline"
          className="min-h-11 justify-self-start lg:col-start-1"
          onClick={() => onGo(note.go!.step)}
        >
          {note.go.label}
        </Button>
      )}
    </section>
  );
}

/** The conclusion in the student's own words: the report's section, written here. */
function OwnWords({ handle, conclusion }: { handle: AttemptHandle; conclusion: string }) {
  const kept = useMemo(
    () => replay(reportProjection, handle.attempt, handle.events).texts.conclusion,
    [handle.attempt, handle.events],
  );
  const [draft, setDraft] = useState<string>();
  const text = draft ?? kept ?? conclusion;
  const latest = useRef({ handle, draft });
  useEffect(() => {
    latest.current = { handle, draft };
  });
  const save = async () => {
    const { handle: h, draft: d } = latest.current;
    if (d === undefined) return;
    const state = replay(reportProjection, h.attempt, h.events);
    const out = decideReport(state, { type: "edit", section: "conclusion", text: d });
    if (out.ok) await h.record(out.events);
  };
  useEffect(() => {
    if (draft === undefined) return;
    const timer = setTimeout(() => void save(), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [draft]);
  // Leaving the step, by any way, keeps what was written.
  useEffect(() => () => void save(), []);
  return (
    <section
      data-note="own"
      aria-labelledby="note-own"
      className="flex flex-col gap-1.5 border-t border-border pt-5"
    >
      <h3 id="note-own" className="text-xl leading-snug font-bold">
        {t("notes.own.title")}
      </h3>
      <p id="note-own-how" className="text-base text-soft">
        {t("notes.own.text")}
      </p>
      <textarea
        aria-label={t("notes.own.label")}
        aria-describedby="note-own-how"
        rows={4}
        maxLength={4000}
        placeholder={t("notes.own.empty")}
        value={text}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void save()}
        className="mt-1.5 field-sizing-content min-h-32 w-full max-w-[62ch] resize-y border border-input bg-surface p-3 text-base leading-relaxed text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      />
      <div className="flex min-h-11 flex-wrap items-center gap-x-4">
        <span role="status" className="text-sm text-soft">
          {kept !== undefined && (draft === undefined || draft === kept)
            ? t("notes.own.saved")
            : ""}
        </span>
        {conclusion && text !== conclusion && (
          <Button
            variant="link"
            className="px-0"
            onClick={() => {
              setDraft(undefined);
              void handle.record([{ kind: "report.reset", data: { section: "conclusion" } }]);
            }}
          >
            {t("notes.own.reset")}
          </Button>
        )}
      </div>
    </section>
  );
}

/** The student's notes, on a sheet of paper across the stage. */
export function NotesStage({
  experiment,
  handle,
  onGo,
}: {
  experiment: ExperimentNotes;
  handle: AttemptHandle;
  onGo: (step: Step) => void;
}) {
  const exam = handle.attempt.mode === "exam";
  const { notes, conclusion } = useMemo(
    () =>
      exam ? { notes: [], conclusion: "" } : notesFor(experiment, handle.attempt, handle.events),
    [exam, experiment, handle.attempt, handle.events],
  );
  return (
    <section
      data-theme="site"
      data-notes
      aria-label={t("notes.title")}
      className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-background px-4 py-6 text-foreground md:min-h-0 md:px-8 md:py-8"
    >
      <div className="mx-auto flex w-full max-w-[60rem] flex-col gap-6">
        {exam ? (
          <>
            <h2 className="font-display text-3xl leading-tight font-bold">
              {t("notes.exam.title")}
            </h2>
            <p className="max-w-[62ch] text-base text-soft">{t("notes.exam.text")}</p>
          </>
        ) : (
          <>
            <h2 className="font-display text-3xl leading-tight font-bold">{t("notes.sheet")}</h2>
            {notes.map((n) => (
              <NoteCard key={n.id} note={n} onGo={onGo} />
            ))}
            <OwnWords handle={handle} conclusion={conclusion} />
          </>
        )}
      </div>
    </section>
  );
}

/** Beside the notes: what they are, and the way on. */
export function NotesGuide({ exam, onDone }: { exam: boolean; onDone: () => void }) {
  return (
    <>
      <h2 className="font-display text-2xl leading-tight font-bold">{t("notes.title")}</h2>
      {!exam && (
        <>
          <p className="text-soft">{t("notes.lead")}</p>
          <p className="border border-border bg-background px-3.5 py-2.5 text-sm">
            {t("notes.numbers")}
          </p>
        </>
      )}
      <Button className="min-h-11" onClick={onDone}>
        {t("notes.write")}
      </Button>
    </>
  );
}

export const spoken = (exam: boolean) => (exam ? "" : `${t("notes.title")}. ${t("notes.lead")}`);
