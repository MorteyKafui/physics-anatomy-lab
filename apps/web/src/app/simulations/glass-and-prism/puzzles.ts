/** The glass's puzzle (ADR 0071): what an unmarked block is made of, by its refractive index. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";

import type { Puzzle } from "../_screen/puzzle";
import { indexOf, INITIAL, MATERIALS, readingsOf, type GlassState } from "./model";

/** As well as a protractor gives it. */
const measured = (s: GlassState) => Number(indexOf(s).toFixed(2));

export const GLASS_PUZZLES: readonly Puzzle<GlassState>[] = [
  {
    kind: "hidden",
    id: "unmarked",
    name: t("gp.puzzle"),
    ask: t("gp.puzzle.ask"),
    secrets: MATERIALS.map((material) => measured({ ...INITIAL, material })),
    start: (n) => ({
      ...INITIAL,
      unmarked: true,
      material: MATERIALS.find((material) => measured({ ...INITIAL, material }) === n)!,
    }),
    answer: measured,
    label: t("gp.puzzle.label"),
    unit: "",
    unitName: "",
    spec: { min: 1, max: 4, step: 0.01, decimals: 2, fine: 0.01, coarse: 0.1 },
    within: 0.03,
    hints: [t("gp.puzzle.hint.angles"), t("gp.puzzle.hint.sines"), t("gp.puzzle.hint.all")],
    why: (s) => {
      // Worked from the ray as it stands, or from the start where it stands straight on or trapped.
      const { next } = readingsOf(s);
      const now = next && s.shape !== "half" ? s : { ...s, shape: "block" as const, angle: 40 };
      return t("gp.puzzle.why", {
        what: t(`gp.puzzle.is.${s.material}` as MessageKey),
        i: now.angle.toFixed(1),
        r: readingsOf(now).next!.toFixed(1),
      });
    },
    hides: { controls: ["material", "round"], graph: true },
  },
];
