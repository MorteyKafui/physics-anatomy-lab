/** The gas's puzzles (ADR 0071): absolute zero from two readings, and what twice the degrees do. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";

import type { GasName } from "@pa/physics";

import type { Puzzle } from "../_screen/puzzle";
import { INITIAL, kelvin, molarOf, readingsOf, under, type GasState } from "./model";

/** Squeezed, so that the gauge moves well over its marks. */
const TIGHT = under({ ...INITIAL, volume: 25 }, "pressure");

/** The gases it may be, by what a mole of each weighs, to the gram. */
const UNKNOWN = {
  4: "helium",
  20: "neon",
  32: "oxygen",
  40: "argon",
  44: "co2",
} as const satisfies Record<number, GasName>;

export const GAS_PUZZLES: readonly Puzzle<GasState>[] = [
  {
    kind: "hidden",
    id: "zero",
    name: t("gs.puzzle.zero"),
    ask: t("gs.puzzle.zero.ask"),
    secrets: [-273],
    start: () => ({ ...TIGHT, unsaid: true }),
    answer: () => -273,
    label: t("gs.puzzle.zero.label"),
    unit: t("gs.unit.c"),
    unitName: t("gs.unit.cName"),
    spec: { min: -1000, max: 0, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // The gauge is read to a kilopascal, which the long way down to nothing makes ten times worse.
    within: 15,
    hints: [
      t("gs.puzzle.zero.hint.read"),
      t("gs.puzzle.zero.hint.slope"),
      t("gs.puzzle.zero.hint.all"),
    ],
    why: () => t("gs.puzzle.zero.why"),
    hides: { graph: true },
  },
  {
    kind: "guess",
    id: "twice",
    name: t("gs.puzzle.twice"),
    ask: t("gs.puzzle.twice.ask"),
    from: under(INITIAL, "pressure"),
    to: { ...under(INITIAL, "pressure"), celsius: 40 },
    options: [
      { id: "same", label: t("gs.puzzle.twice.same") },
      { id: "little", label: t("gs.puzzle.twice.little") },
      { id: "double", label: t("gs.puzzle.twice.double") },
    ],
    right: "little",
    why: t("gs.puzzle.twice.why"),
  },
  {
    kind: "hidden",
    id: "which",
    name: t("gs.puzzle.which"),
    ask: t("gs.puzzle.which.ask"),
    secrets: Object.keys(UNKNOWN).map(Number),
    start: (grams) => ({
      ...INITIAL,
      gas: UNKNOWN[grams as keyof typeof UNKNOWN],
      unnamed: true,
    }),
    answer: (s) => Math.round(molarOf(s)),
    label: t("gs.puzzle.which.label"),
    unit: t("gs.unit.gmol"),
    unitName: t("gs.unit.gmolName"),
    spec: { min: 0, max: 1000, step: 1, decimals: 0, fine: 1, coarse: 10 },
    // The average is given to a metre a second. Argon and carbon dioxide are four apart.
    within: 1,
    hints: [
      t("gs.puzzle.which.hint.read"),
      t("gs.puzzle.which.hint.why"),
      t("gs.puzzle.which.hint.all", { T: kelvin(INITIAL.celsius).toFixed(0) }),
    ],
    why: (s) =>
      t("gs.puzzle.which.why", {
        v: readingsOf(s).speed.toFixed(0),
        T: kelvin(s.celsius).toFixed(0),
        M: Math.round(molarOf(s)),
        gas: t(`gs.gas.${s.gas}`),
      }),
    hides: { controls: ["gas"], graph: true },
  },
];
