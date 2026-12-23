import { hotSolid, methodOfMixtures } from "@pa/experiments";

import { MixturesFigure } from "../../src/mixtures-figure";
import type { Loader, Mounted } from "./loader";

export const figure: Mounted = [
  MixturesFigure,
  {
    parts: ["block", "beaker", "tripod", "burner"],
    water: { calorimeter: hotSolid.water, beaker: 120 },
    thermometer: methodOfMixtures.room,
    covered: true,
    block: "beaker",
    flame: true,
  },
];

export const loader: Loader = {
  view: [60, 14, 220],
  part: "block",
  by: [0, -46],
  seconds: 1.6,
};
