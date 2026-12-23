"use client";

import { t } from "@pa/i18n";
import { LogoLoader } from "@pa/ui";
import { useEffect, useState, type ComponentType, useContext } from "react";

import { BenchWaiting } from "./bench-shapes";
import { LoaderOf } from "./loader-of";

// The table, graph and analysis panels are needed only from step 6, so each lab loads them when
// a step needs them, not with the lab: the lab stays inside its JavaScript budget (e2e
// performance.spec.ts). The service worker keeps every chunk, so they still open offline.

/** How long to wait before asking again for code that did not arrive, ms. */
const RETRY_MS = 3000;

/**
 * A component whose code loads the first time it is shown, with a line saying so until then.
 * Not React.lazy (or next/dynamic, built on it): Suspense waits on a timer before it shows what
 * loaded, and a lab with a stopped clock (the e2e tests' fake clock) would never show it.
 */
export function lazyPanel<P extends object>(
  load: () => Promise<ComponentType<P>>,
  /** What stands in for it: a loader, one the size of the bench, or nothing. */
  placeholder: boolean | "bench" = true,
) {
  let loaded: ComponentType<P> | undefined;
  let loading: Promise<ComponentType<P>> | undefined;
  // A connection that drops for a moment must not lose the panel for good: a load that failed is
  // forgotten, and asked for again shortly and as soon as the device is back online.
  const get = () =>
    (loading ??= load().then(
      (c) => (loaded = c),
      (error: unknown) => {
        loading = undefined;
        throw error;
      },
    ));
  function LazyPanel(props: P) {
    const [Panel, setPanel] = useState(() => loaded);
    const of = useContext(LoaderOf);
    useEffect(() => {
      if (Panel) return;
      let live = true;
      let again: ReturnType<typeof setTimeout> | undefined;
      const ask = () => {
        clearTimeout(again);
        get().then(
          (c) => live && setPanel(() => c),
          () => {
            if (live) again = setTimeout(ask, RETRY_MS);
          },
        );
      };
      ask();
      window.addEventListener("online", ask);
      return () => {
        live = false;
        clearTimeout(again);
        window.removeEventListener("online", ask);
      };
    }, [Panel]);
    if (Panel) return <Panel {...props} />;
    if (placeholder === "bench") return <BenchWaiting />;
    return placeholder ? (
      <div className="flex justify-center p-6">
        <LogoLoader of={of} size={110} label={t("lab.panelLoading")} />
      </div>
    ) : null;
  }
  // Asked for as the pointer or the keyboard reaches what opens it, so the press finds it loaded.
  return Object.assign(LazyPanel, { warm: () => void get().catch(() => undefined) });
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

// The apparatus shelf at the start of Build, with its art.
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

// The bench and the parts tray load when a step first shows them, keeping the lab inside its JavaScript budget.
export const BenchStage = lazyPanel(
  () => import("./bench-stage").then((m) => m.BenchStage),
  "bench",
);
export const PartsTray = lazyPanel(() => import("./bench-stage").then((m) => m.PartsTray), false);

// The exam's clock bar and its hand-in dialog, only in exam mode.

// The settings window and the experiment shelf (LabRoom board) load when they are first opened.
export const LabSettings = lazyPanel(() => import("./settings").then((m) => m.LabSettings), false);
export const ExperimentShelf = lazyPanel(
  () => import("./shelf").then((m) => m.ExperimentShelf),
  false,
);
