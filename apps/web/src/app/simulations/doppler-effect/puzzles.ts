/** The Doppler effect's puzzles (ADR 0071): a speed trap made of sound, and a siren that only comes closer. */
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";

import type { Puzzle } from "../_screen/puzzle";
import {
  ASIDE,
  coneOf,
  endOf,
  FASTER,
  heard,
  INITIAL,
  SOUND,
  SPEED,
  type DopplerState,
} from "./model";

const c = SOUND.toFixed(0);
/** A siren that comes straight at the microphone. */
const COMING: DopplerState = { ...INITIAL, which: "siren-to" };

export const DOPPLER_PUZZLES: readonly Puzzle<DopplerState>[] = [
  {
    kind: "hidden",
    id: "trap",
    name: t("dp.puzzle.trap"),
    ask: t("dp.puzzle.trap.ask"),
    // About 50 to 160 km/h.
    secrets: [14, 22, 28, 36, 45],
    // Close to the track, so that almost all of its speed is toward the microphone, and then away.
    start: (siren) => ({ ...INITIAL, siren, aside: ASIDE.min, trap: true }),
    answer: (s) => s.siren,
    label: t("dp.siren"),
    unit: t("dp.unit.v"),
    unitName: t("dp.unit.vName"),
    spec: SPEED,
    // The meter reads to a hertz, which is a quarter of this at its worst.
    within: 2,
    hints: [
      t("dp.puzzle.trap.hint.read"),
      t("dp.puzzle.trap.hint.why"),
      t("dp.puzzle.trap.hint.all", { c }),
    ],
    why: (s) => {
      const high = heard(s, 0).pitch.toFixed(0);
      const low = heard(s, endOf(s)).pitch.toFixed(0);
      return t("dp.puzzle.trap.why", {
        c,
        high,
        low,
        v: ((Number(c) * (Number(high) - Number(low))) / (Number(high) + Number(low))).toFixed(0),
        kmh: (s.siren * 3.6).toFixed(0),
      });
    },
    hides: { controls: ["case", "siren", "mic", "aside"], graph: "others", watch: true },
  },
  {
    kind: "guess",
    id: "nearer",
    name: t("dp.puzzle.nearer"),
    ask: t("dp.puzzle.nearer.ask", { v: INITIAL.siren }),
    from: { ...COMING, siren: 0 },
    to: COMING,
    options: [
      { id: "rises", label: t("dp.puzzle.nearer.rises") },
      { id: "steady", label: t("dp.puzzle.nearer.steady") },
      { id: "falls", label: t("dp.puzzle.nearer.falls") },
    ],
    right: "steady",
    why: t("dp.puzzle.nearer.why", {
      f: INITIAL.pitch,
      heard: heard(COMING, 0).pitch.toFixed(0),
    }),
    go: true,
  },
  {
    kind: "hidden",
    id: "cone",
    name: t("dp.puzzle.cone"),
    ask: t("dp.puzzle.cone.ask"),
    secrets: [420, 470, 530, 600, 660],
    start: (faster) => ({ ...INITIAL, which: "faster", faster, aside: 20, trap: true }),
    answer: (s) => s.faster,
    label: t("dp.siren"),
    unit: t("dp.unit.v"),
    unitName: t("dp.unit.vName"),
    spec: { ...FASTER, step: 1, fine: 1 },
    within: 5,
    hints: [
      t("dp.puzzle.cone.hint.measure"),
      t("dp.puzzle.cone.hint.why", { c }),
      t("dp.puzzle.cone.hint.all", { c }),
    ],
    why: (s) => {
      const angle = coneOf(s).degrees.toFixed(1);
      return t("dp.puzzle.cone.why", {
        c,
        angle,
        v: (Number(c) / Math.sin((Number(angle) * Math.PI) / 180)).toFixed(0),
      });
    },
    hides: { controls: ["case", "faster"], graph: true, watch: true },
  },
];
