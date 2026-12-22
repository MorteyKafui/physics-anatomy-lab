import { readingUncertainty } from "@pa/analysis";
import { coachProjection, replay } from "@pa/engine";
import { asSolidReading, tabulatedRun, type SolidReading } from "@pa/experiments";
import { THERMOMETER } from "@pa/instruments";
import { t } from "@pa/i18n";

import { solidReport } from "../method-of-mixtures-solid/report-content";

import { percent } from "./build";
import type { ExperimentNotes } from "./types";

export const notes: ExperimentNotes = {
  id: "method-of-mixtures-solid",
  report: solidReport,
  curve: true,
  // The rise is the difference of two temperatures, so the larger it is the less their ± matters.
  good: (attempt, events) => {
    const run = tabulatedRun(
      replay(coachProjection, attempt, events)
        .readings.map(asSolidReading)
        .filter((r): r is SolidReading => r !== undefined),
    );
    const rise = run && run.highest - run.start;
    if (!rise || rise <= 0) return undefined;
    const u = 2 * readingUncertainty(THERMOMETER.resolution, "scale");
    const p = (100 * u) / rise;
    return {
      id: "good",
      title: t("notes.rise.title"),
      text: [
        t("notes.rise.text", {
          rise: rise.toFixed(1),
          u: u.toFixed(1),
          p: percent(p),
          double: percent(2 * p),
        }),
      ],
      figure: `${percent(p)}%`,
      small: t("notes.not", { value: `${percent(2 * p)}%` }),
    };
  },
};
