import { correctPinsBench, lensPins, lensWorld } from "@pa/experiments";

import { LensFigure } from "../../src/converging-lens-figure";
import type { Loader, Mounted } from "./loader";

const pins = correctPinsBench(lensWorld(1), lensPins.objectDistances[0]!);

export const figure: Mounted = [
  LensFigure,
  {
    parts: ["rule", "pin-object", "lens", "pin-search"],
    at: { "pin-object": pins.object, lens: pins.lens, "pin-search": pins.pin },
  },
];

export const loader: Loader = {
  view: [366, 4, 250],
  part: "pin-search",
  by: [-60, 14.6],
  seconds: 1.8,
};
