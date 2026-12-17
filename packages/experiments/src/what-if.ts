/**
 * What if for every practical other than the pendulum (design/mockups/FixExperiment.dc.html,
 * "What if: converging lens"; the pendulum's own model is pendulum-scenarios.ts). A practical
 * offers a few things to change, each within limits its model supports, and the model predicts
 * what the student would see. Every number comes from packages/physics (AGENTS.md rule 1).
 *
 * The limits are physics content, for the physics reviewer: each is where the practical's model
 * stops being the lab's apparatus (a meter past full scale, a lens bench a metre long, water
 * that would boil).
 */
import { fitLine } from "@pa/analysis";
import {
  finalTemperature,
  imageDistance,
  WATER_SPECIFIC_HEAT_CAPACITY,
  type Body,
} from "@pa/physics";

import { convergingLens } from "./converging-lens";
import { lensPins } from "./converging-lens-pins";
import { methodOfMixtures, MIXTURES_THERMOMETER } from "./method-of-mixtures";
import { hotSolid } from "./method-of-mixtures-solid";
import { correctBench, ohmsLaw, trueReadings, type OhmsLawWorld } from "./ohms-law";

export interface WhatIfSlider {
  readonly kind: "slider";
  readonly id: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string;
  readonly digits: number;
}

export interface WhatIfChoice {
  readonly kind: "choice";
  readonly id: string;
  readonly options: readonly { readonly id: string; readonly value: number }[];
}

export type WhatIfControl = WhatIfSlider | WhatIfChoice;
export type WhatIfSet = Readonly<Record<string, number>>;

/** A predicted number; undefined where there is none (no image at all). */
export interface WhatIfQuantity {
  readonly id: string;
  readonly value: number | undefined;
  readonly unit: string;
  readonly digits: number;
}

export interface WhatIfNote {
  readonly key: string;
  readonly params?: Readonly<Record<string, string | number>>;
}

export interface WhatIfModel {
  readonly experiment: string;
  readonly controls: readonly WhatIfControl[];
  /** The practical as the lab sets it up. */
  readonly asSet: WhatIfSet;
  readonly predict: (set: WhatIfSet) => {
    quantities: readonly WhatIfQuantity[];
    notes: readonly WhatIfNote[];
  };
}

const n = (set: WhatIfSet, id: string) => {
  const v = set[id];
  if (v === undefined || !Number.isFinite(v)) throw new RangeError(`what if: no value for ${id}`);
  return v;
};

// --- Ohm's law and the potentiometer --------------------------------------------------------------

/** The lab's jockey places, m: the readings a student would take. */
const PJ = ohmsLaw.jockeyPositions;

export const OHMS_LAW_WHAT_IF: WhatIfModel = {
  experiment: ohmsLaw.id,
  controls: [
    // One to three dry cells: 1.5 V each.
    { kind: "slider", id: "emf", min: 1.5, max: 4.5, step: 1.5, unit: "V", digits: 1 },
    // A fresh dry cell to a run-down one.
    { kind: "slider", id: "r", min: 0.5, max: 3, step: 0.1, unit: "Ω", digits: 1 },
    { kind: "slider", id: "R", min: 0.5, max: 3, step: 0.5, unit: "Ω", digits: 1 },
  ],
  asSet: {
    emf: ohmsLaw.cell.emf,
    r: ohmsLaw.cell.internalResistance,
    R: ohmsLaw.resistor,
  },
  predict: (set) => {
    const world: OhmsLawWorld = {
      emf: n(set, "emf"),
      internalResistance: n(set, "r"),
      resistor: n(set, "R"),
      wireResistance: ohmsLaw.wire.resistance,
      wireLength: ohmsLaw.wire.length,
      ammeter: ohmsLaw.ammeter,
      voltmeter: ohmsLaw.voltmeter,
    };
    const readings = PJ.map((pj) => {
      const r = trueReadings(world, correctBench(pj));
      if (!r.ok) throw new RangeError(`what if: the bench is unsafe at PJ = ${pj} m`);
      return { pj, I: r.current, V: r.voltage };
    });
    const first = readings[0]!;
    const last = readings[readings.length - 1]!;
    const { slope, intercept } = fitLine(readings.map((r) => ({ x: r.V, y: r.I })));
    const notes: WhatIfNote[] = [];
    const full = { I: ohmsLaw.ammeter.scale![1], V: ohmsLaw.voltmeter.scale![1] };
    const over = readings.find((r) => r.I > full.I);
    if (over) notes.push({ key: "ammeterOver", params: { cm: Math.round(over.pj * 100) } });
    if (readings.some((r) => r.V > full.V)) notes.push({ key: "voltmeterOver" });
    notes.push({ key: "line" });
    return {
      quantities: [
        { id: "I-first", value: first.I, unit: "A", digits: 2 },
        { id: "V-first", value: first.V, unit: "V", digits: 2 },
        { id: "I-last", value: last.I, unit: "A", digits: 2 },
        { id: "V-last", value: last.V, unit: "V", digits: 2 },
        { id: "E", value: -intercept / slope, unit: "V", digits: 2 },
        { id: "r", value: -1 / slope, unit: "Ω", digits: 2 },
      ],
      notes,
    };
  },
};

// --- The converging lens, with a screen and with two pins ----------------------------------------

/** Where the object stands on the lab's metre-long bench, cm, and the bench's length. */
const OBJECT_AT = 10;
const BENCH = 100;

const lensModel = (experiment: string): WhatIfModel => ({
  experiment,
  controls: [
    // From well inside f to as far as the bench leaves room for an image.
    { kind: "slider", id: "u", min: 5, max: 50, step: 1, unit: "cm", digits: 1 },
    {
      kind: "choice",
      id: "f",
      options: [
        { id: "10", value: 10 },
        { id: "15", value: convergingLens.lens.focalLength * 100 },
        { id: "20", value: 20 },
      ],
    },
  ],
  asSet: { u: 30, f: convergingLens.lens.focalLength * 100 },
  predict: (set) => {
    const u = n(set, "u");
    const f = n(set, "f");
    if (u === f)
      return {
        quantities: [
          { id: "v", value: undefined, unit: "cm", digits: 1 },
          { id: "m", value: undefined, unit: "", digits: 2 },
        ],
        notes: [{ key: "atF" }],
      };
    const v = imageDistance(u / 100, f / 100) * 100;
    const m = v / u;
    const notes: WhatIfNote[] = [];
    if (v < 0) notes.push({ key: "virtual" });
    else {
      notes.push({ key: m > 1.005 ? "larger" : m < 0.995 ? "smaller" : "same" });
      if (OBJECT_AT + u + v > BENCH)
        notes.push({ key: "offBench", params: { cm: Math.round(OBJECT_AT + u + v) } });
    }
    return {
      quantities: [
        { id: "v", value: v, unit: "cm", digits: 1 },
        { id: "m", value: Math.abs(m), unit: "", digits: 2 },
      ],
      notes,
    };
  },
});

export const LENS_WHAT_IF = lensModel(convergingLens.id);
export const PINS_WHAT_IF = lensModel(lensPins.id);

// --- The method of mixtures ------------------------------------------------------------------------

const water = (grams: number, temperature: number): Body => ({
  mass: grams / 1000,
  specificHeatCapacity: WATER_SPECIFIC_HEAT_CAPACITY,
  temperature,
});
const calorimeter = (temperature: number): Body => ({
  mass: methodOfMixtures.calorimeter.mass,
  specificHeatCapacity: methodOfMixtures.calorimeter.specificHeatCapacity,
  temperature,
});
/** How well a rise is known when the thermometer is read to its least count, %. */
const riseNote = (rise: number): WhatIfNote => ({
  key: "rise",
  params: { percent: ((MIXTURES_THERMOMETER.resolution / rise) * 100).toFixed(1) },
});

export const WATER_WHAT_IF: WhatIfModel = {
  experiment: methodOfMixtures.id,
  controls: [
    // The measuring cylinder holds 100 cm³; the calorimeter, cold and hot together, about 150.
    { kind: "slider", id: "V", min: 20, max: 100, step: 10, unit: "cm³", digits: 0 },
    // Hot enough to give a rise worth reading, short of boiling.
    { kind: "slider", id: "hot", min: 40, max: 90, step: 5, unit: "°C", digits: 0 },
    { kind: "slider", id: "room", min: 20, max: 35, step: 1, unit: "°C", digits: 0 },
  ],
  asSet: {
    V: methodOfMixtures.volumes[0],
    hot: methodOfMixtures.hot.temperature,
    room: methodOfMixtures.room,
  },
  predict: (set) => {
    const room = n(set, "room");
    const final = finalTemperature([
      water(methodOfMixtures.hot.volume, n(set, "hot")),
      water(n(set, "V"), room),
      calorimeter(room),
    ]);
    return {
      quantities: [
        { id: "final", value: final, unit: "°C", digits: 1 },
        { id: "T", value: final - room, unit: "°C", digits: 1 },
      ],
      notes: [riseNote(final - room), { key: "W" }],
    };
  },
};

export const SOLID_WHAT_IF: WhatIfModel = {
  experiment: hotSolid.id,
  controls: [
    {
      kind: "choice",
      id: "c",
      options: hotSolid.metals.map((m) => ({ id: m.id, value: m.c })),
    },
    { kind: "slider", id: "mass", min: 50, max: 200, step: 25, unit: "g", digits: 0 },
    // Enough water to cover the solid, short of filling the calorimeter.
    { kind: "slider", id: "water", min: 30, max: 100, step: 10, unit: "g", digits: 0 },
  ],
  asSet: { c: hotSolid.metals[0].c, mass: hotSolid.solidMass, water: hotSolid.water },
  predict: (set) => {
    const room = methodOfMixtures.room;
    const final = finalTemperature([
      water(n(set, "water"), room),
      calorimeter(room),
      {
        mass: n(set, "mass") / 1000,
        specificHeatCapacity: n(set, "c"),
        temperature: hotSolid.boiling,
      },
    ]);
    return {
      quantities: [
        { id: "final", value: final, unit: "°C", digits: 1 },
        { id: "T", value: final - room, unit: "°C", digits: 1 },
      ],
      notes: [riseNote(final - room)],
    };
  },
};

/** Every practical's What if, other than the pendulum's own. */
export const WHAT_IF_MODELS: readonly WhatIfModel[] = [
  OHMS_LAW_WHAT_IF,
  LENS_WHAT_IF,
  PINS_WHAT_IF,
  WATER_WHAT_IF,
  SOLID_WHAT_IF,
];

export const whatIfModelFor = (experiment: string) =>
  WHAT_IF_MODELS.find((m) => m.experiment === experiment);
