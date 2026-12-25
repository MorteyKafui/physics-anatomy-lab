/** The capacitor's puzzles (ADR 0071): two to guess about, and a can with no value on it. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/capacitor";

import type { Puzzle } from "../_screen/puzzle";
import { CHARGING_INITIAL, INITIAL, switched, type CapState } from "./model";

const ALONE = switched({ ...INITIAL, gap: 4 });

export const CAPACITOR_PUZZLES: readonly Puzzle<CapState>[] = [
  {
    kind: "guess",
    id: "pull",
    name: t("cp.puzzle.pull"),
    ask: t("cp.puzzle.pull.ask"),
    from: ALONE,
    to: { ...ALONE, gap: 12 },
    options: [
      { id: "falls", label: t("cp.puzzle.pull.falls") },
      { id: "same", label: t("cp.puzzle.pull.same") },
      { id: "rises", label: t("cp.puzzle.pull.rises") },
    ],
    right: "rises",
    why: t("cp.puzzle.pull.why"),
  },
  {
    kind: "guess",
    id: "battery",
    name: t("cp.puzzle.battery"),
    ask: t("cp.puzzle.battery.ask"),
    from: { ...CHARGING_INITIAL, emf: 6 },
    to: { ...CHARGING_INITIAL, emf: 12 },
    options: [
      { id: "longer", label: t("cp.puzzle.battery.longer") },
      { id: "same", label: t("cp.puzzle.battery.same") },
      { id: "shorter", label: t("cp.puzzle.battery.shorter") },
    ],
    right: "same",
    why: t("cp.puzzle.battery.why"),
    go: true,
  },
  {
    kind: "hidden",
    id: "unmarked",
    name: t("cp.puzzle.unmarked"),
    ask: t("cp.puzzle.unmarked.ask"),
    secrets: [220, 330, 470, 560, 680, 820, 1000],
    start: (farads) => ({ ...CHARGING_INITIAL, emf: 10, farads }),
    answer: (s) => s.farads,
    label: t("cp.puzzle.unmarked.label"),
    unit: "µF",
    unitName: t("cp.unit.uf"),
    spec: { min: 0, max: 10_000, step: 1, decimals: 0, fine: 10, coarse: 100 },
    within: 25,
    hints: [
      t("cp.puzzle.unmarked.hint.tau"),
      t("cp.puzzle.unmarked.hint.stop"),
      t("cp.puzzle.unmarked.hint.all"),
    ],
    why: (s) =>
      t("cp.puzzle.unmarked.why", { c: s.farads, s: ((s.ohms * s.farads) / 1e3).toFixed(2) }),
    // The time constant, large at the top of the panel, would say it.
    hides: { controls: ["look", "farads"], watch: true },
  },
];
