"use client";

import { t } from "@pa/i18n";
import { LogoLoader } from "@pa/ui";
import type { Step } from "@pa/engine";
import { useCallback, useEffect, useRef, useState } from "react";

import type { FrameStep } from "../introduction/types";
import { lessonStep } from "../lesson-progress";
import type { AttemptHandle } from "../use-attempt";

import type { ExperimentNotes } from "./types";

/** Loads an experiment's notes: () => import("../notes/<id>"). */
export type LoadNotes = () => Promise<{ notes: ExperimentNotes }>;

/**
 * Your notes, for the lab's frame, in place of Conclude (ADR 0059). Its code, its words and the
 * report they are worked out by load when the student stands on the step.
 */
export function useNotes(handle: AttemptHandle, load: LoadNotes): FrameStep | undefined {
  const { state } = handle;
  const on = state.step === "conclude";
  const exam = handle.attempt.mode === "exam";
  const [loaded, setLoaded] = useState<{ notes: ExperimentNotes; ui: typeof import("./notes") }>();
  useEffect(() => {
    if (!on || loaded) return;
    let live = true;
    void Promise.all([load(), import("./notes")]).then(([{ notes }, ui]) => {
      if (live) setLoaded({ notes, ui });
    });
    return () => {
      live = false;
    };
  }, [on, loaded, load]);

  // Reading these notes is reading the feedback, which is what the accepted value waits for.
  const asked = useRef(false);
  const unread = on && !exam && !!loaded && !state.acceptedValueShown;
  useEffect(() => {
    if (!unread || asked.current) return;
    asked.current = true;
    void (async () => {
      await handle.dispatch({ type: "read-feedback" });
      await handle.dispatch({ type: "reveal-accepted-value" });
    })();
  }, [unread, handle]);

  const onGo = useCallback(
    (step: Step) => void handle.dispatch({ type: "go-to-step", step }),
    [handle],
  );
  const onDone = useCallback(
    () =>
      void (async () => {
        await handle.dispatch({ type: "complete-step" }, [lessonStep("conclude")]);
        await handle.dispatch({ type: "go-to-step", step: "report" });
      })(),
    [handle],
  );

  if (!on) return undefined;
  if (!loaded)
    return {
      main: (
        <div className="flex min-h-[60vw] flex-1 items-center justify-center bg-background md:min-h-0">
          <LogoLoader of={handle.attempt.experimentId} size={150} label={t("lab.panelLoading")} />
        </div>
      ),
      guide: null,
      line: "",
      loading: true,
    };
  const { notes, ui } = loaded;
  return {
    main: <ui.NotesStage experiment={notes} handle={handle} onGo={onGo} />,
    guide: <ui.NotesGuide exam={exam} onDone={onDone} />,
    line: ui.spoken(exam),
  };
}
