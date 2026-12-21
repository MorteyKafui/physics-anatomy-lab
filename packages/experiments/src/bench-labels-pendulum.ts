// Right and wrong on the bench, Tricky steps and step times (bench-labels.ts) for the simple
// pendulum, in their own module: its lab imports them by path and loads them after the bench.
import { gFromPeriod, periodExact, placeById, recordedPeriod } from "@pa/physics";

import { fixed, type BenchLabels } from "./bench-labels";
import { simplePendulum } from "./simple-pendulum";

const P = simplePendulum;
const g = placeById("earth").g;
const rad = (deg: number) => (deg * Math.PI) / 180;
/** The lab's pendulum, swinging through its 8°, and the same pendulum swung out to 30°. */
const T = periodExact({ length: P.length, g, amplitude: rad(P.amplitudeDeg) });
const wide = periodExact({ length: P.length, g, amplitude: rad(30) });
/** Counting "1" as the stopwatch starts times one swing fewer, still divided by 20. */
const fromOne = recordedPeriod(T, P.swings, 1);
const gOf = (period: number) => fixed(gFromPeriod(P.length, period), 2);

export const PENDULUM_LABELS: BenchLabels = {
  experiment: P.id,
  labels: {
    measure: [
      {
        id: "count",
        part: "bob",
        good: { n: String(P.swings), t: fixed(P.swings * T, 2), g: gOf(T) },
        bad: { n: String(P.swings), t: fixed(P.swings * fromOne, 2), g: gOf(fromOne) },
      },
      {
        id: "swing",
        part: "thread",
        at: [0.6, 0.3],
        good: { deg: String(P.amplitudeDeg), T: fixed(T, 3), g: gOf(T) },
        bad: { deg: "30", T: fixed(wide, 3), g: gOf(wide) },
      },
    ],
  },
  tricky: ["measure", "plot"],
  minutes: {
    question: 1,
    predict: 2,
    build: 4,
    check: 2,
    measure: 15,
    tabulate: 5,
    plot: 10,
    analyse: 6,
    conclude: 2,
    report: 5,
  },
};
