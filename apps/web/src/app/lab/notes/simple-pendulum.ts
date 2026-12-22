import { coachProjection, replay } from "@pa/engine";
import { asReading, simplePendulum, swingsTimed, type TimedReading } from "@pa/experiments";
import { ANTICIPATED_EVENT } from "@pa/instruments";
import { t } from "@pa/i18n";

import { reportContent } from "../report/content";

import { percent } from "./build";
import type { ExperimentNotes } from "./types";

/** How late a hand-held stopwatch can be read: two standard deviations of one press, s. */
const SLIP = 2 * ANTICIPATED_EVENT.delaySd;

export const notes: ExperimentNotes = {
  id: "simple-pendulum",
  report: reportContent,
  // Many swings share one slip of the thumb. Said of the shortest timing, where it matters most,
  // and only of a reading that did time them all.
  good: (attempt, events) => {
    const timed = replay(coachProjection, attempt, events)
      .readings.filter(
        (r) => swingsTimed(r.data as unknown as TimedReading) >= simplePendulum.swings,
      )
      .flatMap((r) => asReading(r) ?? [])
      .sort((a, b) => a.t - b.t)[0];
    if (!timed) return undefined;
    const share = (100 * SLIP) / timed.t;
    const one = share * simplePendulum.swings;
    return {
      id: "good",
      title: t("notes.swings.title", { n: simplePendulum.swings }),
      text: [
        t("notes.swings.text", {
          slip: SLIP.toFixed(1),
          l: timed.l.toFixed(3),
          t: timed.t.toFixed(2),
          share: percent(share),
          one: percent(one),
        }),
      ],
      figure: `${percent(share)}%`,
      small: t("notes.not", { value: `${percent(one)}%` }),
    };
  },
};
