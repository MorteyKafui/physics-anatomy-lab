"use client";

import { t } from "@pa/i18n";
import { useEffect, useState, type ComponentType } from "react";

// The table, graph and analysis panels are needed only from step 6, so each lab loads them when
// a step needs them, not with the lab: the lab stays inside its JavaScript budget (e2e
// performance.spec.ts). The service worker keeps every chunk, so they still open offline.

/**
 * A component whose code loads the first time it is shown, with a line saying so until then.
 * Not React.lazy (or next/dynamic, built on it): Suspense waits on a timer before it shows what
 * loaded, and a lab with a stopped clock (the e2e tests' fake clock) would never show it.
 */
function lazyPanel<P extends object>(load: () => Promise<ComponentType<P>>, placeholder = true) {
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
      <p className="p-4 text-sm text-muted-foreground">{t("lab.panelLoading")}</p>
    ) : null;
  };
}

export const TableBuilder = lazyPanel(() => import("./table-panel").then((m) => m.TableBuilder));
export const GraphPanel = lazyPanel(() => import("./graph-panel").then((m) => m.GraphPanel));
export const AnalysePanel = lazyPanel(() => import("./analyse").then((m) => m.AnalysePanel));
export const AnswerLine = lazyPanel(() => import("./analyse").then((m) => m.AnswerLine), false);
export const Calculator = lazyPanel(() => import("./analyse").then((m) => m.Calculator), false);
export const QuoteLine = lazyPanel(() => import("./analyse").then((m) => m.QuoteLine), false);
// The tutor (ADR 0043) loads the first time its Ask tab is opened: most students never open it.
export const TutorPanel = lazyPanel(() => import("./tutor/tutor-panel").then((m) => m.TutorPanel));
// The What if panel loads the first time it opens, so the lab does not download it up front.
export const PendulumWhatIf = lazyPanel(
  () => import("./what-if/pendulum-sheet").then((m) => m.PendulumWhatIf),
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
