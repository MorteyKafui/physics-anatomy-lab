"use client";

import type { MixturesPart } from "@pa/apparatus/mixtures-figure";
import {
  correctSolidBench,
  hotSolid as H,
  labSolidWorld,
  methodOfMixtures as M,
  MIXTURES_THERMOMETER,
  solidPeak,
  solidThermometer,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/introduction/method-of-mixtures-solid";

import { MixturesBenchStage, ThermometerCloseUp } from "../mixtures/bench";
import { MIXTURES_APPARATUS } from "../mixtures/shelf-state";
import { Stage } from "../stage";

import { climb, MixturesLook, mixturesParts, stroke } from "./mixtures-parts";
import type { IntroBenchProps, Introduction } from "./types";

const SPEED = 4;
/** Always copper here, and said so: the student's own metal is theirs to find (decision 7). */
const COPPER = labSolidWorld(H.metals.find((m) => m.id === "copper")!);
const NUMBERS = {
  thermometer: MIXTURES_THERMOMETER.resolution,
  cylinder: 1,
  capacity: M.cylinderCapacity,
  balance: 0.1,
  mass: M.calorimeter.mass * 1000,
  c: M.calorimeter.specificHeatCapacity,
  hot: H.boiling,
  block: COPPER.mass,
  speed: SPEED,
};

/** The careful run with `cold` g of water, as it stands `ran` seconds after the block goes in. */
function mixture(cold: number, ran: number | undefined) {
  const inside = correctSolidBench({ ...COPPER, water: cold });
  const peak = solidPeak(inside);
  return {
    peak,
    thermometer: ran === undefined ? M.room : solidThermometer(inside, Math.min(ran, peak.at)),
  };
}

function Bench({ values, time, ran, part, quiet, label }: IntroBenchProps) {
  const cold = values.cold!;
  const { peak, thermometer } = mixture(cold, ran);
  const inside = ran !== undefined;
  return (
    <Stage
      label={t("intro.stage")}
      size="small"
      closeUp={
        !quiet && (
          <ThermometerCloseUp
            reading={thermometer}
            caption={t("intro.method-of-mixtures-solid.closeUp", {
              temperature: thermometer.toFixed(1),
            })}
          />
        )
      }
    >
      <MixturesBenchStage
        figure={{
          parts: MIXTURES_APPARATUS.solid,
          water: { calorimeter: cold, beaker: inside ? 110 : 120 },
          thermometer,
          covered: inside,
          stroke: stroke(ran, peak.at, time),
          block: inside ? "calorimeter" : "beaker",
          display: "0.0",
          flame: !inside,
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
  id: H.id,
  numbers: NUMBERS,
  parts: mixturesParts("solid", NUMBERS),
  controls: [
    {
      id: "cold",
      unit: "g",
      min: 40,
      max: 100,
      start: H.water,
      least: 1,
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
  words: ["c", "calorimeter", "final"],
};
