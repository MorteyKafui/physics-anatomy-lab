"use client";
// The two mixtures practicals' Watch both (watch.tsx): the lab's own calorimeter as it stood for
// the reading the mistake is worst in, beside the right way. The temperatures are the run's own
// reading and the shortfall its finding worked out with the heat model; the water is the run's own.
import { MixturesFigure } from "@pa/apparatus/mixtures-figure";
import {
  asMixturesReading,
  asSolidReading,
  methodOfMixtures,
  type MixturesReading,
  type SolidReading,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import type { ComponentProps, ReactElement } from "react";

import { MIXTURES_APPARATUS } from "../mixtures/shelf-state";
import type { WatchFor } from "./watch";

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
const num = (v: string | number | undefined) => Number(v ?? 0);
type Figure = Partial<ComponentProps<typeof MixturesFigure>>;

/** The reading a read-too-early finding names (it gives that reading's time), else the first. */
const named = <R extends { t: number }>(rs: readonly R[], seconds: string | number | undefined) =>
  rs.find((r) => Math.round(r.t) === num(seconds)) ?? rs[0];

/** The early reading beside the highest: the run's own reading and the finding's shortfall. */
const early = (P: string, highest: number, celsius: number, draw: (x: Figure) => ReactElement) => ({
  yours: {
    figure: draw({ thermometer: highest }),
    caption: msg(`${P}.early.yours`, { read: highest.toFixed(1), celsius }),
  },
  right: {
    figure: draw({ thermometer: highest + celsius }),
    caption: msg(`${P}.early.right`, { highest: (highest + celsius).toFixed(1) }),
  },
});

/** Water at two temperatures. */
export const watchWater: WatchFor = (m, data) => {
  const readings = data.map(asMixturesReading).filter((r): r is MixturesReading => !!r);
  const r = named(readings, m.params.seconds);
  if (!r) return undefined;
  const draw = (extra: Figure) => (
    <MixturesFigure
      parts={MIXTURES_APPARATUS.water}
      water={{ calorimeter: r.volume + methodOfMixtures.hot.volume }}
      covered
      thermometer={r.highest}
      className="w-full"
      label={msg("review.any.watchFigure")}
      {...extra}
    />
  );
  const P = "experiments.method-of-mixtures.watch";
  switch (m.rule) {
    case "mixtures-read-before-peak":
      return early(P, r.highest, num(m.params.celsius), draw);
    case "mixtures-not-covered":
      return {
        yours: {
          figure: draw({ covered: false }),
          caption: msg(`${P}.lid.yours`, { celsius: num(m.params.celsius) }),
        },
        right: { figure: draw({}), caption: msg(`${P}.lid.right`) },
      };
    default:
      return undefined;
  }
};

/** A hot solid. */
export const watchSolid: WatchFor = (m, data) => {
  const readings = data.map(asSolidReading).filter((r): r is SolidReading => !!r);
  const r = named(readings, m.params.seconds);
  if (!r) return undefined;
  const draw = (extra: Figure) => (
    <MixturesFigure
      parts={MIXTURES_APPARATUS.solid}
      water={{ calorimeter: r.water }}
      block="calorimeter"
      covered
      thermometer={r.highest}
      className="w-full"
      label={msg("review.any.watchFigure")}
      {...extra}
    />
  );
  const P = "experiments.method-of-mixtures-solid.watch";
  const grams = num(m.params.grams);
  switch (m.rule) {
    case "solid-read-before-peak":
      return early(P, r.highest, num(m.params.celsius), draw);
    case "solid-not-covered":
      return {
        yours: {
          figure: draw({ covered: false }),
          caption: msg(`${P}.lid.yours`, { percent: num(m.params.percent) }),
        },
        right: { figure: draw({}), caption: msg(`${P}.lid.right`) },
      };
    case "solid-water-carried":
      return {
        // On its way across, the lid off: the drops on the block show.
        yours: {
          figure: draw({ block: "air", covered: false, wet: true }),
          caption: msg(`${P}.wet.yours`, { grams }),
        },
        right: {
          figure: draw({ block: "air", covered: false }),
          caption: msg(`${P}.wet.right`),
        },
      };
    case "solid-splashed":
      return {
        yours: {
          // The lid off, so the water's level shows.
          figure: draw({ covered: false, water: { calorimeter: r.water - grams } }),
          caption: msg(`${P}.splash.yours`, { grams }),
        },
        right: { figure: draw({ covered: false }), caption: msg(`${P}.splash.right`) },
      };
    default:
      return undefined;
  }
};
