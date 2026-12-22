"use client";

import { t } from "@pa/i18n";
import { LogoLoader } from "@pa/ui";
import { useEffect, useState, type ComponentType } from "react";

// The table, graph and analysis panels are needed only from step 6, so each lab loads them when
// a step needs them, not with the lab: the lab stays inside its JavaScript budget (e2e
// performance.spec.ts). The service worker keeps every chunk, so they still open offline.

/**
 * A component whose code loads the first time it is shown, with a line saying so until then.
 * Not React.lazy (or next/dynamic, built on it): Suspense waits on a timer before it shows what
 * loaded, and a lab with a stopped clock (the e2e tests' fake clock) would never show it.
 */
export function lazyPanel<P extends object>(
  load: () => Promise<ComponentType<P>>,
  placeholder = true,
) {
  let loaded: ComponentType<P> | undefined;
  let loading: Promise<ComponentType<P>> | undefined;
  const get = () => (loading ??= load().then((c) => (loaded = c)));
  return function LazyPanel(props: P) {
    const [Panel, setPanel] = useState(() => loaded);
    useEffect(() => {
      if (Panel) return;
      let live = true;
      void get().then((c) => live && setPanel(() => c));
      return () => {
        live = false;
      };
    }, [Panel]);
    if (Panel) return <Panel {...props} />;
    return placeholder ? (
      <div className="flex justify-center p-6">
        <LogoLoader size={72} label={t("lab.panelLoading")} />
      </div>
    ) : null;
  };
}

export const TableBuilder = lazyPanel(() => import("./table-panel").then((m) => m.TableBuilder));
export const GraphPanel = lazyPanel(() => import("./graph-panel").then((m) => m.GraphPanel));
export const AnalysePanel = lazyPanel(() => import("./analyse").then((m) => m.AnalysePanel));
export const AnswerLine = lazyPanel(() => import("./analyse").then((m) => m.AnswerLine), false);
export const Calculator = lazyPanel(() => import("./analyse").then((m) => m.Calculator), false);
export const QuoteLine = lazyPanel(() => import("./analyse").then((m) => m.QuoteLine), false);
// The What if panel loads the first time it opens, so the lab does not download it up front.
// The live tiles and What changed load once the Measure step has a reading, not with the lab.
export const LiveTileRow = lazyPanel(
  () => import("./live-tiles").then((m) => m.LiveTileRow),
  false,
);
export const WhatChanged = lazyPanel(
  () => import("./live-tiles").then((m) => m.WhatChanged),
  false,
);
export const PendulumWhatIf = lazyPanel(
  () => import("./what-if/pendulum-sheet").then((m) => m.PendulumWhatIf),
  false,
);
export const PracticalWhatIf = lazyPanel(
  () => import("./what-if/practical-sheet").then((m) => m.PracticalWhatIf),
  false,
);
export const ScenarioBar = lazyPanel(
  () => import("./what-if/scenario-bar").then((m) => m.ScenarioBar),
  false,
);

// The steps before Build has begun: the part cards and the apparatus shelf, with their art.
export const MeetApparatus = lazyPanel(() =>
  import("./meet-apparatus").then((m) => m.MeetApparatus),
);
export const ApparatusShelf = lazyPanel(() =>
  import("./apparatus-shelf").then((m) => m.ApparatusShelf),
);

// The skill drills, before the first reading only.
export const SkillDrill = lazyPanel(() => import("./drills/skill-drill").then((m) => m.SkillDrill));
// The first-run tour and the start picker are shown once, so they load when shown.
export const Tour = lazyPanel(() => import("@pa/ui/components/tour").then((m) => m.Tour), false);
export const StartPicker = lazyPanel(
  () => import("./start-picker").then((m) => m.StartPicker),
  false,
);
// The readings so far appear after the first reading, so their table loads then.
export const ReadingsTable = lazyPanel(
  () => import("./readings-table").then((m) => m.ReadingsTable),
  false,
);

// The bench and the parts tray: from Predict on, not on the first screen (Question), so they load
// when a step first shows the bench, keeping the lab inside its JavaScript budget.
export const BenchStage = lazyPanel(() => import("./bench-stage").then((m) => m.BenchStage));
export const PartsTray = lazyPanel(() => import("./bench-stage").then((m) => m.PartsTray), false);

// The exam's clock bar and its hand-in dialog, only in exam mode.
export const ExamBar = lazyPanel(() => import("./exam/bar").then((m) => m.ExamBar), false);

// The lesson details (LessonDetails board) load after the bench, with their words.
export const LessonButton = lazyPanel(
  () => import("./lesson-panel").then((m) => m.LessonButton),
  false,
);
export const LessonTicked = lazyPanel(
  () => import("./lesson-panel").then((m) => m.LessonTicked),
  false,
);
export const LessonPanel = lazyPanel(
  () => import("./lesson-panel").then((m) => m.LessonPanel),
  false,
);
