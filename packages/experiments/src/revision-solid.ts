/**
 * The method of mixtures with a hot solid's revision sheet (revision-sheet.ts). Every number is
 * worked out by the heat model on the approved bench, or is a stated fact of the lab: the masses
 * the question sets, the given specific heat capacities and the instruments' least counts.
 */
import { SOLID_FIX } from "./fix-mixtures";
import { hotSolid } from "./method-of-mixtures-solid";
import { solidSheet } from "./method-of-mixtures-solid-sheets";
import { causeEffect, percent, printed, type RevisionPractical } from "./revision-sheet";

const m = solidSheet();
const copper = m.metals[0]!;

export const SOLID_REVISION: RevisionPractical<unknown> = {
  experiment: hotSolid.id,
  copy: "solid",
  fix: SOLID_FIX as RevisionPractical<unknown>["fix"],
  results: [{ id: "c", as: "percent" }],
  params: {
    solid: m.solid,
    water: m.water,
    calorimeter: m.calorimeter,
    boiling: m.boiling,
    room: m.room,
    cc: m.given.calorimeter,
    cw: m.given.water,
    minutes: copper.minutes.length - 1,
  },
  numbers: [
    {
      id: "c",
      value: `${printed(copper.c, 3, "sf")} J kg⁻¹ K⁻¹`,
      params: { T: printed(copper.minutes[1]!, 1), own: copper.metal.c },
    },
    {
      id: "peak",
      value: `${printed(copper.peak.at, 0)} s`,
      params: { T: printed(copper.peak.temperature, 1) },
    },
    {
      id: "carried",
      value: `${percent(causeEffect(SOLID_FIX, "water-carried", "c"))}%`,
      params: { g: hotSolid.film },
    },
    { id: "readEarly", value: `${percent(causeEffect(SOLID_FIX, "read-early", "c"))}%` },
    { id: "air", value: `${printed(m.airPerMinute, 0)}% a minute` },
    { id: "leastCounts", value: `${m.balance} g · ${m.thermometer} °C` },
  ],
  precautions: ["quick", "shake", "gently", "stir", "lid", "highest"].map((p) => ({
    key: `experiments.method-of-mixtures-solid.report.precaution.${p}`,
  })),
  sources: [
    {
      key: "experiments.method-of-mixtures-solid.report.source.leastCount",
      params: { grams: m.balance, celsius: m.thermometer },
    },
    { key: "experiments.method-of-mixtures-solid.report.source.slow" },
    { key: "experiments.method-of-mixtures-solid.report.source.carried" },
    { key: "experiments.method-of-mixtures-solid.report.source.splashed" },
  ],
};
