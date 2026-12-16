import type { Step } from "@pa/engine";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import type { TourStop } from "@pa/ui/components/tour";

/**
 * Each practical's step tours (Mortey, 10 December 2026: the tour should know the practical and
 * the step): for each step, the parts to point at, in order. A stop's words are the practical's
 * own, `tour.<practical>.<step>.<stop>.title` and `.text`; a stop whose part is not on the screen
 * is skipped by the tour. A practical with no entry here has the screen tour only, until its
 * overhaul adds one ("How a practical is built", master plan).
 */
type Stops = Partial<Record<Step, readonly { stop: string; target: string }[]>>;

const STEPS_NAV = (): string => `nav[aria-label="${t("lab.steps.label")}"]`;

const TOURS: Record<string, Stops> = {
  "simple-pendulum": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "tray", target: '[data-tour="tray"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "drill", target: '[data-tour="drill"]' },
      { stop: "next", target: "[data-next-reading]" },
      { stop: "length", target: '[data-tour="length"]' },
      { stop: "timing", target: '[data-tour="timing"]' },
      { stop: "readout", target: '[data-tour="readout"]' },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
  "ohms-law": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "wiring", target: '[data-tour="bench"]' },
      { stop: "leads", target: '[data-tour="leads"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "drill", target: '[data-tour="drill"]' },
      { stop: "next", target: "[data-next-reading]" },
      { stop: "dials", target: '[data-tour="dials"]' },
      { stop: "jockey", target: '[data-tour="jockey"]' },
      { stop: "key", target: '[data-tour="key"]' },
      { stop: "readout", target: '[data-tour="readout"]' },
      { stop: "take", target: '[data-tour="take"]' },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
  "converging-lens": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "next", target: "[data-next-step]" },
      { stop: "handles", target: "[data-holder-handle]" },
      { stop: "lens", target: '[data-tour="lens-control"]' },
      { stop: "gauze", target: '[data-tour="gauze"]' },
      { stop: "screen", target: "[data-close-up]" },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "drill", target: '[data-tour="drill"]' },
      { stop: "next", target: "[data-next-reading]" },
      { stop: "controls", target: '[data-tour="controls"]' },
      { stop: "screen", target: "[data-close-up]" },
      { stop: "eye", target: '[data-tour="eye"]' },
      { stop: "take", target: '[data-tour="take"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
  "converging-lens-pins": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "next", target: "[data-next-step]" },
      { stop: "handles", target: "[data-holder-handle]" },
      { stop: "lens", target: '[data-tour="lens-control"]' },
      { stop: "tips", target: '[data-tour="tips"]' },
      { stop: "view", target: "[data-close-up]" },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "drill", target: '[data-tour="drill"]' },
      { stop: "next", target: "[data-next-reading]" },
      { stop: "view", target: "[data-close-up]" },
      { stop: "controls", target: '[data-tour="controls"]' },
      { stop: "eye", target: '[data-tour="eye"]' },
      { stop: "take", target: '[data-tour="take"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
  "method-of-mixtures": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "next", target: "[data-next-step]" },
      { stop: "cylinder", target: '[data-tour="cylinder"]' },
      { stop: "thermometer", target: '[data-close-up="thermometer"]' },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "next", target: "[data-next-reading]" },
      { stop: "pour", target: '[data-tour="pour"]' },
      { stop: "trace", target: '[data-tour="trace"]' },
      { stop: "thermometer", target: '[data-close-up="thermometer"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
  "method-of-mixtures-solid": {
    question: [
      { stop: "meet", target: '[data-tour="meet"]' },
      { stop: "coach", target: '[data-tour="coach"]' },
    ],
    predict: [
      { stop: "predict", target: '[data-tour="predict"]' },
      { stop: "bench", target: "[data-viewport-controls]" },
    ],
    build: [
      { stop: "shelf", target: '[data-tour="shelf"]' },
      { stop: "next", target: "[data-next-step]" },
      { stop: "balance", target: '[data-tour="balance"]' },
      { stop: "thermometer", target: '[data-close-up="thermometer"]' },
    ],
    check: [{ stop: "checks", target: '[data-tour="checks"]' }],
    measure: [
      { stop: "next", target: "[data-next-reading]" },
      { stop: "move", target: '[data-tour="move"]' },
      { stop: "minutes", target: '[data-tour="minutes"]' },
      { stop: "thermometer", target: '[data-close-up="thermometer"]' },
      { stop: "zoom", target: "[data-viewport-controls]" },
    ],
    tabulate: [{ stop: "table", target: '[data-tour="table"]' }],
    plot: [{ stop: "graph", target: '[data-tour="graph"]' }],
    analyse: [{ stop: "analyse", target: '[data-tour="analyse"]' }],
    conclude: [{ stop: "coach", target: '[data-tour="coach"]' }],
    report: [{ stop: "report", target: '[data-tour="report"]' }],
  },
};

/** Whether a practical has a tour for this step (its words load only when it is opened). */
export function hasStepTour(experimentId: string, step: Step): boolean {
  return (TOURS[experimentId]?.[step]?.length ?? 0) > 0;
}

/**
 * The step's tour, its words loaded first: they are kept out of every page's download until a
 * student opens a tour (the lab's JavaScript budget).
 */
export async function loadStepTour(experimentId: string, step: Step): Promise<TourStop[]> {
  await import("@pa/i18n/tours");
  return stepTourFor(experimentId, step);
}

/** The step's tour for a practical, in its own words (registered); empty where it has none. */
export function stepTourFor(
  experimentId: string,
  step: Step,
  params: Record<string, string | number> = {},
): TourStop[] {
  const stops = TOURS[experimentId]?.[step] ?? [];
  return stops.flatMap(({ stop, target }) => {
    const key = `tour.${experimentId}.${step}.${stop}`;
    if (!hasMessage(`${key}.title` as MessageKey)) return [];
    return [
      {
        target: target || STEPS_NAV(),
        title: t(`${key}.title` as MessageKey, params),
        text: t(`${key}.text` as MessageKey, params),
      },
    ];
  });
}
