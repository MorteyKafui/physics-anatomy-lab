import { OhmsLawFigure } from "../../src/ohms-law-figure";
import type { Loader, Mounted } from "./loader";

export const figure: Mounted = [
  OhmsLawFigure,
  // No leads: one joined to the jockey would have to stretch as it moves. The jockey is lifted:
  // sliding it along the wire is the mistake the lab warns about.
  { leads: [], jockey: { at: 0.45, pressed: false } },
];

export const loader: Loader = {
  view: [270, 122, 270],
  part: "jockey",
  by: [120, -25],
  seconds: 1.8,
};
