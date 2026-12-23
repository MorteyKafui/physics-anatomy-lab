import { methodOfMixtures } from "@pa/experiments";

import { MixturesFigure } from "../../src/mixtures-figure";
import type { Loader, Mounted } from "./loader";

export const figure: Mounted = [
  MixturesFigure,
  {
    parts: ["calorimeter", "thermometer", "stirrer"],
    water: { calorimeter: 90, beaker: 0 },
    thermometer: methodOfMixtures.room,
    covered: true,
    stroke: 0,
  },
];

export const loader: Loader = { view: [182, 30, 250], part: "stirrer", by: [0, 13], seconds: 0.9 };
