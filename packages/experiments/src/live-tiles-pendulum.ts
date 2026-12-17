// This practical's live tiles (live-tiles.ts), in its own module: its lab imports it by path
// (@pa/experiments/live-tiles-pendulum) and loads no other practical's code.
import { times, type LivePart } from "./live-tiles";
import { asReading, READING_PLAN } from "./pendulum-table";
import { simplePendulum } from "./simple-pendulum";

const N = simplePendulum.swings;

export const PENDULUM_LIVE: LivePart<ReturnType<typeof asReading> & object> = {
  experiment: simplePendulum.id,
  parse: asReading,
  target: READING_PLAN.lengths.length,
  tiles: (r) => {
    const T = r.t / N;
    return [
      { id: "l", value: r.l * 100, unit: "cm", digits: 1 },
      { id: "t", value: r.t, unit: "s", digits: 2 },
      { id: "T", value: T, unit: "s", digits: 3 },
      { id: "T2", value: T * T, unit: "s²", digits: 3 },
    ];
  },
  // The student's own factors: equal in a careful run, which is the straight line's reason.
  note: (a, b) => ({
    key: "lab.live.why.simple-pendulum",
    params: { lf: times(a.l, b.l), t2f: times((a.t / N) ** 2, (b.t / N) ** 2) },
  }),
};
