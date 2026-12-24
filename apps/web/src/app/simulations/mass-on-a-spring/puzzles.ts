/** The spring's puzzles (ADR 0071): an unmarked can to weigh, and a world to name by its gravity. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import { placeById, type PlaceId } from "@pa/physics";

import type { Puzzle } from "../_screen/puzzle";
import { gOf, INITIAL, readingsOf, type SpringState } from "./model";

const WORLDS = ["moon", "mercury", "venus", "neptune"] as const satisfies readonly PlaceId[];

export const SPRING_PUZZLES: readonly Puzzle<SpringState>[] = [
  {
    kind: "hidden",
    id: "can",
    name: t("ms.puzzle.can"),
    ask: t("ms.puzzle.can.ask"),
    // None of them is a load the slotted masses can make.
    secrets: [80, 130, 170, 220, 280],
    start: (load) => ({ ...INITIAL, can: true, load }),
    answer: (s) => s.load,
    label: t("ms.puzzle.can.label"),
    unit: t("ms.unit.g"),
    unitName: t("ms.unit.gName"),
    spec: { min: 1, max: 1000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // The spring's own share is 7 g, and a stopwatch by hand gives a few more.
    within: 12,
    hints: [
      t("ms.puzzle.can.hint.time"),
      t("ms.puzzle.can.hint.formula"),
      t("ms.puzzle.can.hint.all"),
    ],
    why: (s) => {
      const { period } = readingsOf(s);
      return t("ms.puzzle.can.why", {
        period: period.toFixed(3),
        k: s.stiffness,
        all: ((s.stiffness * period ** 2 * 1000) / (4 * Math.PI ** 2)).toFixed(0),
      });
    },
    hides: { controls: ["load"], layers: ["forces"], graph: "others", watch: true },
  },
  {
    kind: "hidden",
    id: "world",
    name: t("ms.puzzle.world"),
    ask: t("ms.puzzle.world.ask"),
    secrets: WORLDS.map((id) => placeById(id).g),
    start: (g) => ({ ...INITIAL, place: WORLDS.find((id) => placeById(id).g === g)! }),
    answer: gOf,
    label: t("ms.puzzle.world.label"),
    unit: t("ms.unit.g2"),
    unitName: t("ms.unit.g2Name"),
    spec: { min: 0.1, max: 50, step: 0.01, decimals: 2, fine: 0.1, coarse: 1 },
    within: 0.4,
    hints: [
      t("ms.puzzle.world.hint.stretch"),
      t("ms.puzzle.world.hint.formula"),
      t("ms.puzzle.world.hint.all"),
    ],
    why: (s) =>
      t("ms.puzzle.world.why", {
        place: t(`ms.world.${s.place}` as MessageKey),
        cm: readingsOf(s).stretch.toFixed(1),
        m: s.load,
      }),
    hides: { controls: ["place"], layers: ["forces"], graph: "others" },
  },
];
