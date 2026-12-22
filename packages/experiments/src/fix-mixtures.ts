/**
 * Fix the experiment for the two method-of-mixtures practicals (design/mockups/
 * FixExperiment.dc.html): water at two temperatures (Experiment 62) and a hot solid (Experiment
 * 64). Temperatures come from packages/physics: the final temperature of the bodies mixed, and
 * Newton's cooling for heat lost on the way. Each mistake is a change to what the student read or
 * to what truly went into the calorimeter, by amounts the lab itself uses.
 */
import { fitLine } from "@pa/analysis";
import { parallaxShift } from "@pa/instruments";
import {
  finalTemperature,
  newtonCooling,
  specificHeatCapacityFromMixture,
  WATER_SPECIFIC_HEAT_CAPACITY,
  type Body,
} from "@pa/physics";

import type { FixPractical } from "./fix-the-experiment";
import { methodOfMixtures, MIXTURES_THERMOMETER } from "./method-of-mixtures";
import { hotSolid } from "./method-of-mixtures-solid";
import { MEASURING_CYLINDER } from "@pa/instruments";

const ROOM = methodOfMixtures.room;
const CW = WATER_SPECIFIC_HEAT_CAPACITY;
const CAL = methodOfMixtures.calorimeter;
const calorimeter = (temperature: number): Body => ({
  mass: CAL.mass,
  specificHeatCapacity: CAL.specificHeatCapacity,
  temperature,
});
const water = (grams: number, temperature: number): Body => ({
  mass: grams / 1000,
  specificHeatCapacity: CW,
  temperature,
});

/** Reading a scale from well to one side, °. */
const STEEP_VIEW_DEG = 30;
/** The question's story: the thermometer read while still rising, this far below its highest, °C. */
export const READ_EARLY = 1;
/** The question's story: the hot water left standing in its beaker before pouring, s. */
const STOOD = 60;

// --- Water at two temperatures: V against 1/T meets the V axis at −(50 + W) ---------------------

export interface WaterReading {
  /** The cold water's volume as read, cm³, and the rise T as read, °C. */
  readonly V: number;
  readonly T: number;
}

export interface WaterNumbers {
  readonly readings: readonly WaterReading[];
}

const HOT = methodOfMixtures.hot;

/** The rise for each cold volume, with the hot water at `hot` °C when it goes in. */
function rises(hot: number = HOT.temperature): WaterReading[] {
  return methodOfMixtures.volumes.map((V) => {
    const final = finalTemperature([water(HOT.volume, hot), water(V, ROOM), calorimeter(ROOM)]);
    return { V, T: final - ROOM };
  });
}

const each = (n: WaterNumbers, f: (r: WaterReading) => WaterReading): WaterNumbers => ({
  readings: n.readings.map(f),
});

export const WATER_FIX: FixPractical<WaterNumbers> = {
  experiment: methodOfMixtures.id,
  right: { readings: rises() },
  tiles: ({ readings }) => {
    const { intercept } = fitLine(readings.map((r) => ({ x: 1 / r.T, y: r.V })));
    return [
      { id: "intercept", value: intercept, unit: "cm³", digits: 1 },
      { id: "W", value: -intercept - HOT.volume, unit: "g", digits: 1 },
    ];
  },
  causes: [
    {
      id: "read-early",
      step: "measure",
      apply: (n) => each(n, (r) => ({ ...r, T: r.T - READ_EARLY })),
    },
    {
      id: "thermometer-at-angle",
      step: "measure",
      apply: (n) =>
        each(n, (r) => ({
          ...r,
          T: r.T + parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, STEEP_VIEW_DEG),
        })),
    },
    {
      // The cylinder read from above: each cold volume read high by its parallax.
      id: "cylinder-from-above",
      step: "measure",
      apply: (n) =>
        each(n, (r) => ({
          ...r,
          V: r.V + parallaxShift(MEASURING_CYLINDER.pointerHeight ?? 0, STEEP_VIEW_DEG),
        })),
    },
    {
      // Cooler hot water lowers every rise in proportion: the line turns, but where it meets the
      // V axis, and so W, does not move.
      id: "hot-water-stood",
      step: "measure",
      apply: () => ({
        readings: rises(newtonCooling(HOT.temperature, ROOM, methodOfMixtures.loss.beaker, STOOD)),
      }),
    },
  ],
  questions: [
    {
      id: "water-w-negative",
      answer: "read-early",
      choices: ["read-early", "thermometer-at-angle", "hot-water-stood", "cylinder-from-above"],
    },
    {
      id: "water-w-low",
      answer: "cylinder-from-above",
      choices: ["hot-water-stood", "read-early", "cylinder-from-above", "thermometer-at-angle"],
    },
    {
      id: "water-w-high",
      answer: "thermometer-at-angle",
      choices: ["cylinder-from-above", "thermometer-at-angle", "read-early", "hot-water-stood"],
    },
  ],
};

// --- A hot solid: c from the heat it gives up ----------------------------------------------------

export interface SolidNumbers {
  /** The highest temperature the student read, °C. */
  readonly final: number;
}

/** The story's solid: copper, the first of the lab's metals. */
const METAL = hotSolid.metals[0];
const solid = (temperature: number): Body => ({
  mass: hotSolid.solidMass / 1000,
  specificHeatCapacity: METAL.c,
  temperature,
});
/** The highest temperature with these bodies in the calorimeter. */
const mixed = (...extra: Body[]) =>
  finalTemperature([water(hotSolid.water, ROOM), calorimeter(ROOM), ...extra]);

/** Transferring the solid this long, s: the question's story of a slow transfer. */
const SLOW_TRANSFER = 4 * hotSolid.transferWithin;

export const SOLID_FIX: FixPractical<SolidNumbers> = {
  experiment: hotSolid.id,
  right: { final: mixed(solid(hotSolid.boiling)) },
  tiles: ({ final }) => [
    { id: "final", value: final, unit: "°C", digits: 1 },
    {
      // The student's working: what they weighed and read, with the final temperature they read.
      id: "c",
      value: specificHeatCapacityFromMixture({
        solidMass: hotSolid.solidMass / 1000,
        solidTemperature: hotSolid.boiling,
        waterMass: hotSolid.water / 1000,
        calorimeterMass: CAL.mass,
        calorimeterSpecificHeatCapacity: hotSolid.given.calorimeter,
        initialTemperature: ROOM,
        finalTemperature: final,
        waterSpecificHeatCapacity: hotSolid.given.water,
      }),
      unit: "J kg⁻¹ K⁻¹",
      digits: 0,
    },
  ],
  causes: [
    {
      // Not shaken: a film of boiling water goes in with the solid.
      id: "water-carried",
      step: "measure",
      apply: () => ({
        final: mixed(solid(hotSolid.boiling), water(hotSolid.film, hotSolid.boiling)),
      }),
    },
    {
      // Cooling in the air on the way across.
      id: "slow-transfer",
      step: "measure",
      apply: () => ({
        final: mixed(solid(newtonCooling(hotSolid.boiling, ROOM, hotSolid.air, SLOW_TRANSFER))),
      }),
    },
    {
      // Dropped, not lowered: water splashes out before the heat is shared, so less water warms.
      id: "splashed",
      step: "measure",
      apply: () => ({
        final: finalTemperature([
          water(hotSolid.water - hotSolid.splash, ROOM),
          calorimeter(ROOM),
          solid(hotSolid.boiling),
        ]),
      }),
    },
    {
      id: "read-early",
      step: "measure",
      apply: (n) => ({ final: n.final - READ_EARLY }),
    },
    {
      id: "thermometer-at-angle",
      step: "measure",
      apply: (n) => ({
        final: n.final + parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, STEEP_VIEW_DEG),
      }),
    },
  ],
  questions: [
    {
      id: "solid-c-high",
      answer: "water-carried",
      choices: ["slow-transfer", "water-carried", "read-early", "thermometer-at-angle"],
    },
    {
      id: "solid-c-low",
      answer: "slow-transfer",
      choices: ["water-carried", "thermometer-at-angle", "slow-transfer", "splashed"],
    },
    {
      id: "solid-c-very-low",
      answer: "read-early",
      choices: ["read-early", "splashed", "slow-transfer", "water-carried"],
    },
  ],
};
