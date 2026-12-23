"use client";

import { t } from "@pa/i18n";
import { LogoLoader } from "@pa/ui";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { FramePlayback } from "../lab-frame";
import { lessonStep } from "../lesson-progress";
import type { AttemptHandle } from "../use-attempt";
import { useBenchClock } from "../use-bench-clock";

import type { IntroState } from "./introduction";
import type { FrameStep, Introduction } from "./types";

/** Loads an experiment's Introduction: () => import("../introduction/<id>"). */
export type LoadIntroduction = () => Promise<{ introduction: Introduction }>;

/** Recorded as the student moves between its parts, so a reopened lab opens on the same one. */
const PART = "introduction.part";

/**
 * An experiment's Introduction, asked for as its lab's code arrives, on a first visit: the lab
 * would otherwise ask only once it had opened the attempt, and a slow connection waited twice.
 * Someone with an attempt already may be past it, so for them it still waits for the step.
 */
export function introductionOf(id: string, load: LoadIntroduction): LoadIntroduction {
  let loading: ReturnType<LoadIntroduction> | undefined;
  // A load that fails is forgotten, so the step asks again.
  const once = () =>
    (loading ??= load().catch((e: unknown) => {
      loading = undefined;
      throw e;
    }));
  const firstVisit = () => {
    try {
      return localStorage.getItem(`pa:attempt:${id}`) === null;
    } catch {
      return true;
    }
  };
  if (typeof window !== "undefined" && firstVisit())
    void Promise.all([once(), import("./introduction")]).catch(() => undefined);
  return once;
}

function lastPart(handle: AttemptHandle): number {
  // Read again later, it starts from the beginning.
  if (handle.state.completed.includes("introduction")) return 0;
  const last = handle.events.findLast((e) => e.kind === PART);
  const at = (last?.data as { at?: unknown } | null)?.at;
  return typeof at === "number" && [0, 1, 2, 3].includes(at) ? at : 0;
}

/**
 * The Introduction, for the lab's frame: the bench on the stage and the guide beside it, sharing
 * one state. Its code, its words and the bench load when the student stands on the step, and
 * nothing here runs on any other.
 */
export function useIntroduction(
  handle: AttemptHandle,
  load: LoadIntroduction,
): (FrameStep & { playback: FramePlayback | undefined }) | undefined {
  const on = handle.state.step === "introduction";
  const [loaded, setLoaded] = useState<{
    intro: Introduction;
    ui: typeof import("./introduction");
  }>();
  const [state, setState] = useState<IntroState>();
  useEffect(() => {
    if (!on || loaded) return;
    let live = true;
    void Promise.all([load(), import("./introduction")]).then(([{ introduction }, ui]) => {
      if (live) setLoaded({ intro: introduction, ui });
    });
    return () => {
      live = false;
    };
  }, [on, loaded, load]);
  // Each visit to the step starts where it should: where they were, or the beginning.
  const [visiting, setVisiting] = useState(false);
  if (loaded && on !== visiting) {
    setVisiting(on);
    setState(on ? loaded.ui.startOf(loaded.intro, lastPart(handle)) : undefined);
  }

  // The clock runs, and Pause is offered, only while something on the bench can move: a bench that
  // stands still is drawn once, not sixty times a second.
  const moving =
    on &&
    !!loaded &&
    !!state &&
    loaded.ui.BEATS[state.beat] !== "parts" &&
    (loaded.intro.moves === true || (state.ranAt !== undefined && !state.over));
  const clock = useBenchClock(moving);
  const { now, subscribe, playing, setPlaying } = clock;
  // A run that has gone all the way is over: the bench stands at its end.
  useEffect(() => {
    if (!loaded || !state || state.ranAt === undefined || state.over) return;
    const { intro, ui } = loaded;
    const lasts = intro.run!.lasts(state.values);
    return subscribe(() => {
      if (ui.ranFor({ intro, state }, now())! >= lasts) setState((s) => s && { ...s, over: true });
    });
  }, [loaded, state, now, subscribe]);

  const set = useCallback(
    (change: Partial<IntroState>) => {
      setState((s) => s && { ...s, ...change });
      if (change.beat !== undefined)
        void handle.record([{ kind: PART, data: { at: change.beat } }]);
    },
    [handle],
  );
  const onDone = useCallback(
    () =>
      void (async () => {
        await handle.dispatch({ type: "complete-step" }, [lessonStep("introduction")]);
        await handle.dispatch({ type: "go-to-step", step: "build" });
      })(),
    [handle],
  );
  const again = useCallback(
    () =>
      setState((s) => loaded && s && { ...loaded.ui.startOf(loaded.intro, s.beat), part: s.part }),
    [loaded],
  );
  const playback = useMemo<FramePlayback | undefined>(
    () => ({ ...(moving ? { clock: { playing, setPlaying } } : {}), onReset: again }),
    [moving, playing, setPlaying, again],
  );

  if (!on) return undefined;
  if (!loaded || !state)
    return {
      main: (
        <div className="flex min-h-[60vw] flex-1 items-center justify-center bg-background md:min-h-0">
          <LogoLoader of={handle.attempt.experimentId} size={150} label={t("lab.panelLoading")} />
        </div>
      ),
      guide: null,
      line: "",
      playback: undefined,
      loading: true,
    };
  const { intro, ui } = loaded;
  const shared = { intro, state, set, clock };
  return {
    main: <ui.IntroStage {...shared} />,
    guide: <ui.IntroGuide {...shared} onDone={onDone} />,
    line: ui.lineOf(intro, state.beat),
    playback,
  };
}
