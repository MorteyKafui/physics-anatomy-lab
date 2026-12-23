import { convergingLens, correctLensBench, lensWorld, screenImage } from "@pa/experiments";

import { LensFigure } from "../../src/converging-lens-figure";
import type { Loader, Mounted } from "./loader";

const world = lensWorld(1);
const bench = correctLensBench(world, convergingLens.objectDistances[0]!);
const image = screenImage(world, bench);

export const figure: Mounted = [
  LensFigure,
  {
    parts: ["rule", "raybox", "lens", "screen"],
    at: { raybox: bench.object, lens: bench.lens, screen: bench.screen },
    image:
      image.kind === "image"
        ? { half: convergingLens.objectHalfHeight * image.magnification, blur: 0, offset: 0 }
        : undefined,
  },
];

export const loader: Loader = {
  view: [366, -8, 250],
  part: "screen",
  by: [-60, 14.6],
  seconds: 1.8,
};
