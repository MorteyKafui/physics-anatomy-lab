"use client";

import type { MixturesPart } from "@pa/apparatus/mixtures-figure";
import {
  correctMixturesBench,
  methodOfMixtures as E,
  mixturesAt,
  mixturesPeak,
  MIXTURES_THERMOMETER,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/introduction/method-of-mixtures";
import { MEASURING_CYLINDER } from "@pa/instruments";

import { MixturesBenchStage, ThermometerCloseUp } from "../mixtures/bench";
import { MIXTURES_APPARATUS } from "../mixtures/shelf-state";
import { Stage } from "../stage";

import { climb, MixturesLook, mixturesParts, stroke } from "./mixtures-parts";
import type { IntroBenchProps, Introduction } from "./types";

const SPEED = 4;
const NUMBERS = {
  thermometer: MIXTURES_THERMOMETER.resolution,
  cylinder: MEASURING_CYLINDER.resolution,
  capacity: E.cylinderCapacity,
  balance: 0.1,
  mass: E.calorimeter.mass * 1000,
  c: E.calorimeter.specificHeatCapacity,
  hot: E.hot.temperature,
  hotVolume: E.hot.volume,
  block: 100,
  speed: SPEED,
};

/** The careful run at V cm³ of cold water, as it stands `ran` seconds after the pour. */
function mixture(cold: number, ran: number | undefined) {
  const poured = correctMixturesBench(cold);
  const peak = mixturesPeak(poured);
  const now =
    ran === undefined
      ? { thermometer: E.room as number, layered: 0 }
      : mixturesAt(poured, Math.min(ran, peak.at));
  return { peak, ...now };
}

function Bench({ values, time, ran, part, quiet, label }: IntroBenchProps) {
  const cold = values.cold!;
  const { peak, thermometer, layered } = mixture(cold, ran);
  const poured = ran !== undefined;
  return (
    <Stage
      label={t("intro.stage")}
      size="small"
      closeUp={
        !quiet && (
          <ThermometerCloseUp
            reading={thermometer}
            caption={t("intro.method-of-mixtures.closeUp", { temperature: thermometer.toFixed(1) })}
          />
        )
      }
    >
      <MixturesBenchStage
        figure={{
          parts: MIXTURES_APPARATUS.water,
          water: {
            calorimeter: cold + (poured ? E.hot.volume : 0),
            beaker: poured ? 0 : E.hot.volume,
            cylinder: 0,
          },
          layered,
          thermometer,
          covered: true,
          stroke: stroke(ran, peak.at, time),
          flame: !poured,
          ...(part
            ? { highlight: part.id as MixturesPart, letters: { [part.id]: part.letter } }
            : {}),
          label,
        }}
      />
    </Stage>
  );
}

export const introduction: Introduction = {
  id: E.id,
  numbers: NUMBERS,
  parts: mixturesParts("water", NUMBERS),
  controls: [
    {
      id: "cold",
      unit: "cm³",
      min: Math.min(...E.volumes),
      max: Math.max(...E.volumes),
      start: 50,
      least: MEASURING_CYLINDER.resolution,
      fine: 1,
      coarse: 10,
    },
  ],
  run: { speed: SPEED, lasts: ({ cold }) => mixture(cold!, undefined).peak.at },
  read: ({ cold }, ran) => {
    const { peak, thermometer } = mixture(cold!, ran);
    return climb(thermometer, ran, peak, cold!);
  },
  Bench,
  Look: MixturesLook,
  words: ["calorimeter", "equivalent", "rise"],
};
