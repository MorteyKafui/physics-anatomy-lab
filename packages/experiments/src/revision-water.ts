/**
 * The method of mixtures' revision sheet (revision-sheet.ts). Every number is worked out by the
 * heat model on the approved bench, or is a stated fact of the lab: the hot water the question
 * sets and the instruments' least counts.
 */
import { READ_EARLY, WATER_FIX } from "./fix-mixtures";
import { methodOfMixtures } from "./method-of-mixtures";
import { mixturesSheet } from "./method-of-mixtures-sheets";
import { printed, type RevisionPractical } from "./revision-sheet";

const m = mixturesSheet();
const W = -m.intercept - m.hotVolume;
const right = WATER_FIX.tiles(WATER_FIX.right).find((t) => t.id === "W")!;
const early = WATER_FIX.causes.find((c) => c.id === "read-early")!;
const earlyW = WATER_FIX.tiles(early.apply(WATER_FIX.right)).find((t) => t.id === "W")!;

export const WATER_REVISION: RevisionPractical<unknown> = {
  experiment: methodOfMixtures.id,
  copy: "water",
  fix: WATER_FIX as RevisionPractical<unknown>["fix"],
  results: [{ id: "W", as: "unit" }],
  params: {
    hot: m.hotVolume,
    hotT: m.hotTemperature,
    room: m.room,
    slope: printed(m.slope, 0),
    intercept: printed(m.intercept, 1),
    W: printed(W, 1),
    first: methodOfMixtures.volumes[0]!,
    last: methodOfMixtures.volumes.at(-1)!,
    count: methodOfMixtures.volumes.length,
  },
  numbers: [
    { id: "W", value: `${printed(W, 1)} g`, params: { model: printed(m.waterEquivalent, 1) } },
    { id: "intercept", value: `${printed(m.intercept, 1)} cm³`, params: { hot: m.hotVolume } },
    {
      id: "slope",
      value: `${printed(m.slope, 0)} cm³ °C`,
      params: { hot: m.hotVolume, hotT: m.hotTemperature, room: m.room },
    },
    {
      id: "readEarly",
      value: `${printed(Math.abs(earlyW.value - right.value), 1)} g`,
      params: { celsius: READ_EARLY },
    },
    { id: "hot", value: `${m.hotVolume} cm³ · ${m.hotTemperature} °C` },
    { id: "leastCounts", value: `${m.thermometer} °C · ${m.cylinder} cm³` },
  ],
  precautions: ["lid", "stir", "quick", "highest", "thermometerEye", "cylinderEye"].map((p) => ({
    key: `experiments.method-of-mixtures.report.precaution.${p}`,
  })),
  sources: [
    {
      key: "experiments.method-of-mixtures.report.source.leastCount",
      params: { celsius: m.thermometer, cm3: m.cylinder },
    },
    { key: "experiments.method-of-mixtures.report.source.early" },
    { key: "experiments.method-of-mixtures.report.source.uncovered" },
    { key: "experiments.method-of-mixtures.report.source.thermometerAngle" },
  ],
};
