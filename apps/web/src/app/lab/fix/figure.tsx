"use client";
// Each practical's own Anatomy bench on the Fix the experiment screen (FixExperiment board), posed
// by the numbers the screen shows: the pendulum swinging at the cause's angle with the stopwatch at
// its t, the lens holders where u and v put them, the calorimeter's thermometer at the highest
// temperature read. A practical with no pose here shows its bench as set up.
import { PendulumBench } from "@pa/apparatus";
import { LensFigure } from "@pa/apparatus/converging-lens-figure";
import { MixturesFigure } from "@pa/apparatus/mixtures-figure";
import { OhmsLawFigure } from "@pa/apparatus/ohms-law-figure";
import {
  CORRECT_LEADS,
  FIX_WIDE_SWING_DEG,
  hotSolid,
  methodOfMixtures,
  simplePendulum,
  type FixTile,
} from "@pa/experiments";

import { MIXTURES_APPARATUS } from "../mixtures/shelf-state";

const value = (tiles: readonly FixTile[], id: string) => tiles.find((t) => t.id === id)?.value;

/** Where the object holder stands on the lens bench's rule, m. */
const OBJECT_AT = 0.1;

export function FixFigure({
  experiment,
  tiles,
  cause,
  label,
}: {
  experiment: string;
  tiles: readonly FixTile[];
  /** The cause being tried, if any: it may change the pose (a wide swing). */
  cause: string | undefined;
  label: string;
}) {
  const common = { label, className: "mx-auto block max-h-[46dvh] w-full" };
  switch (experiment) {
    case simplePendulum.id: {
      const deg = cause === "wide-swing" ? FIX_WIDE_SWING_DEG : simplePendulum.amplitudeDeg;
      return (
        <PendulumBench
          {...common}
          angle={(deg * Math.PI) / 180}
          stopwatchSeconds={value(tiles, "time") ?? 0}
        />
      );
    }
    case "converging-lens":
    case "converging-lens-pins": {
      const u = (value(tiles, "u") ?? 0) / 100;
      const v = (value(tiles, "v") ?? 0) / 100;
      const lens = OBJECT_AT + u;
      return experiment === "converging-lens" ? (
        <LensFigure
          {...common}
          parts={["rule", "raybox", "lens", "screen"]}
          at={{ raybox: OBJECT_AT, lens, screen: lens + v }}
          marks={["lens", "screen"]}
        />
      ) : (
        <LensFigure
          {...common}
          parts={["rule", "pin-object", "lens", "pin-search"]}
          at={{ "pin-object": OBJECT_AT, lens, "pin-search": lens + v }}
          marks={["lens", "pin-search"]}
        />
      );
    }
    case "ohms-law":
      return (
        <OhmsLawFigure {...common} leads={CORRECT_LEADS} jockey={{ at: 0.8, pressed: true }} />
      );
    case methodOfMixtures.id:
      return (
        <MixturesFigure
          {...common}
          parts={MIXTURES_APPARATUS.water}
          water={{ calorimeter: methodOfMixtures.volumes[0] + methodOfMixtures.hot.volume }}
          covered
        />
      );
    case hotSolid.id:
      return (
        <MixturesFigure
          {...common}
          parts={MIXTURES_APPARATUS.solid}
          water={{ calorimeter: hotSolid.water }}
          block="calorimeter"
          thermometer={value(tiles, "final")}
          covered
        />
      );
    default:
      return null;
  }
}
