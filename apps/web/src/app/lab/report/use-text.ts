"use client";

import { decideReport, replay, reportProjection } from "@pa/engine";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AttemptHandle } from "../use-attempt";

/** A pause in typing this long saves the text, so a closed page loses nothing. */
const SAVE_AFTER_MS = 600;

/**
 * One section of the report, written somewhere other than the report: the conclusion in Your
 * notes, the precautions and part (b) in an exam. It is saved after a pause, on leaving the box,
 * and on leaving the page's step.
 */
export function useReportText(handle: AttemptHandle, section: string, start = "") {
  const kept = useMemo(
    () => replay(reportProjection, handle.attempt, handle.events).texts[section],
    [handle.attempt, handle.events, section],
  );
  const [draft, setDraft] = useState<string>();
  const latest = useRef({ handle, draft });
  useEffect(() => {
    latest.current = { handle, draft };
  });
  const save = useCallback(async () => {
    const { handle: h, draft: d } = latest.current;
    if (d === undefined) return;
    const state = replay(reportProjection, h.attempt, h.events);
    const out = decideReport(state, { type: "edit", section, text: d });
    if (out.ok) await h.record(out.events);
  }, [section]);
  useEffect(() => {
    if (draft === undefined) return;
    const timer = setTimeout(() => void save(), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [draft, save]);
  useEffect(() => () => void save(), [save]);
  const reset = useCallback(() => {
    setDraft(undefined);
    void latest.current.handle.record([{ kind: "report.reset", data: { section } }]);
  }, [section]);
  return {
    text: draft ?? kept ?? start,
    /** What they wrote is in the attempt, and nothing newer is waiting. */
    saved: kept !== undefined && (draft === undefined || draft === kept),
    setText: setDraft,
    save,
    reset,
  };
}
