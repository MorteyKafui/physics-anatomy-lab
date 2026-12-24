/** The trolley's puzzles (ADR 0071): a graph to match, and what a load does to friction. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";

import type { Puzzle } from "../_screen/puzzle";
import { G, INITIAL, INITIAL_PULLED, momentOf, runOf, type TrolleyState } from "./model";
import { totalOf, withPull } from "./pulled";

/** How far apart two lines can be and still look like one: m/s up, and seconds along. */
const [UP, ALONG] = [0.11, 0.08];

/**
 * Whether two set-ups draw the same velocity graph. It asks the graphs, not the set-ups: felt on a
 * steep ramp and wheels on a gentle one can gather speed alike, and either is right.
 */
export function sameGraph(a: TrolleyState, b: TrolleyState): boolean {
  const [x, y] = [runOf(a), runOf(b)];
  if (x.how !== y.how || Math.abs(x.ends - y.ends) > ALONG) return false;
  // The two lines must also stop at the same height.
  const stop = (s: TrolleyState, ends: number) => momentOf(s, ends * 0.999).v;
  if (Math.abs(stop(a, x.ends) - stop(b, y.ends)) > UP) return false;
  const last = Math.min(x.ends, y.ends) * 0.999;
  return Array.from({ length: 41 }, (_, i) => (last * i) / 40).every(
    (time) => Math.abs(momentOf(a, time).v - momentOf(b, time).v) <= UP,
  );
}

/** What hangs while the parcel is weighed, g: enough to pull the heaviest well. */
const WEIGHS = 200;
/** The pull divided by the acceleration, kg, with no parcel: all that moves, and a little for what rubs. */
const bare = (() => {
  const s = { ...INITIAL_PULLED, hanging: WEIGHS };
  return ((WEIGHS / 1000) * G) / withPull(s).acceleration;
})();

const HOLDS: TrolleyState = { ...INITIAL, surface: "felt", slope: 8 };

export const TROLLEY_PUZZLES: readonly Puzzle<TrolleyState>[] = [
  {
    kind: "match",
    id: "velocity",
    name: t("tr.puzzle.velocity"),
    ask: t("tr.puzzle.velocity.ask"),
    track: "velocity",
    start: INITIAL,
    targets: [
      { ...INITIAL, slope: 14 },
      { ...INITIAL, slope: 5, start: 80 },
      { ...INITIAL, slope: 10, start: 150, push: 1.2 },
      { ...INITIAL, slope: 6, start: 120, push: 0.8 },
      { ...INITIAL, slope: 3, start: 50 },
    ],
    near: sameGraph,
    hints: [
      t("tr.puzzle.velocity.hint.slope"),
      t("tr.puzzle.velocity.hint.push"),
      t("tr.puzzle.velocity.hint.start"),
    ],
    why: (s) =>
      t(s.push ? "tr.puzzle.velocity.why.push" : "tr.puzzle.velocity.why", {
        deg: s.slope,
        cm: s.start,
        push: s.push.toFixed(1),
      }),
  },
  {
    kind: "guess",
    id: "loaded",
    name: t("tr.puzzle.loaded"),
    ask: t("tr.puzzle.loaded.ask"),
    from: HOLDS,
    to: { ...HOLDS, load: 1000 },
    options: [
      { id: "slips", label: t("tr.puzzle.loaded.slips") },
      { id: "stays", label: t("tr.puzzle.loaded.stays") },
    ],
    right: "stays",
    why: t("tr.puzzle.loaded.why"),
    go: true,
  },
  {
    kind: "hidden",
    id: "parcel",
    name: t("tr.puzzle.parcel"),
    ask: t("tr.puzzle.parcel.ask"),
    secrets: [300, 450, 600, 750, 900],
    start: (parcel) => ({ ...INITIAL_PULLED, hanging: WEIGHS, parcel }),
    answer: (s) => s.parcel ?? 0,
    label: t("tr.puzzle.parcel.label"),
    unit: t("tr.unit.g"),
    unitName: t("tr.unit.gName"),
    spec: { min: 0, max: 2000, step: 1, decimals: 0, fine: 10, coarse: 100 },
    // The graph is read to about a hundredth of a second and of a metre per second.
    within: 60,
    hints: [
      t("tr.puzzle.parcel.hint.read"),
      t("tr.puzzle.parcel.hint.mass", { F: ((WEIGHS / 1000) * G).toFixed(2) }),
      t("tr.puzzle.parcel.hint.all", {
        F: ((WEIGHS / 1000) * G).toFixed(2),
        bare: bare.toFixed(2),
      }),
    ],
    why: (s) => {
      const { acceleration, force } = withPull(s);
      const all = force / acceleration;
      return t("tr.puzzle.parcel.why", {
        F: force.toFixed(2),
        a: acceleration.toFixed(2),
        all: (Number(force.toFixed(2)) / Number(acceleration.toFixed(2))).toFixed(2),
        bare: (all - (s.parcel ?? 0) / 1000).toFixed(2),
        parcel: s.parcel ?? 0,
        total: totalOf(s).toFixed(2),
      });
    },
    hides: {
      controls: ["hanging", "load", "pad"],
      layers: ["arrows", "forces"],
      graph: "others",
      watch: true,
    },
  },
  {
    kind: "guess",
    id: "coast",
    name: t("tr.puzzle.coast"),
    ask: t("tr.puzzle.coast.ask"),
    from: INITIAL_PULLED,
    to: { ...INITIAL_PULLED, hanging: 150 },
    options: [
      { id: "stops", label: t("tr.puzzle.coast.stops") },
      { id: "same", label: t("tr.puzzle.coast.same") },
      { id: "faster", label: t("tr.puzzle.coast.faster") },
    ],
    right: "same",
    why: t("tr.puzzle.coast.why"),
    go: true,
  },
];
