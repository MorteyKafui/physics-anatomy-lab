/** The launcher's puzzles (ADR 0071): land in a tray, and where to aim at a target that drops. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";

import type { Puzzle } from "../_screen/puzzle";
import { flightOf, INITIAL, inTray, type LaunchState } from "./model";

const HIGH: LaunchState = { ...INITIAL, height: 45 };
/** Aimed level from 45 cm it falls for 0.303 s, so a distance is a speed. */
const levelFor = (cm: number): LaunchState => ({
  ...HIGH,
  angle: 0,
  speed: Math.round(cm / 10 / 0.303) / 10,
  tray: cm,
});
const DROPS: LaunchState = { ...INITIAL, target: "drop" };

export const LAUNCH_PUZZLES: readonly Puzzle<LaunchState>[] = [
  {
    kind: "aim",
    id: "tray",
    name: t("pl.puzzle.tray"),
    ask: t("pl.puzzle.tray.ask"),
    secrets: [80, 100, 120, 140],
    start: (cm) => ({ ...HIGH, tray: cm }),
    hits: inTray,
    missed: (s) => {
      const off = Math.round(flightOf(s).landing.x * 100 - s.tray);
      return t(off < 0 ? "pl.puzzle.tray.short" : "pl.puzzle.tray.long", {
        cm: String(Math.abs(off)),
      });
    },
    answer: levelFor,
    hints: [
      t("pl.puzzle.tray.hint.level"),
      t("pl.puzzle.tray.hint.speed"),
      t("pl.puzzle.tray.hint.all"),
    ],
    why: (s) =>
      s.angle === 0
        ? t("pl.puzzle.tray.why.level", {
            t: flightOf(s).landing.t.toFixed(3),
            u: s.speed.toFixed(1),
            cm: s.tray,
          })
        : t("pl.puzzle.tray.why", {
            t: flightOf(s).landing.t.toFixed(3),
            along: flightOf(s).at(0).vx.toFixed(2),
            m: flightOf(s).landing.x.toFixed(2),
          }),
    hides: { layers: ["noAir"], graph: "others", watch: true },
  },
  {
    kind: "guess",
    id: "drop",
    name: t("pl.puzzle.drop"),
    ask: t("pl.puzzle.drop.ask"),
    from: DROPS,
    to: { ...DROPS, angle: 32 },
    options: [
      { id: "above", label: t("pl.puzzle.drop.above") },
      { id: "at", label: t("pl.puzzle.drop.at") },
      { id: "below", label: t("pl.puzzle.drop.below") },
    ],
    right: "at",
    why: t("pl.puzzle.drop.why"),
    go: true,
  },
];
