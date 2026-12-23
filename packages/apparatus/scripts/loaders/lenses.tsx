import { imageDistance } from "@pa/physics";

import { LensesFigure, type LensesFigureProps } from "../../src/lenses";
import { nothing, type Loader, type Mounted } from "./loader";

/** The bench with its screen at `at` cm: what the loader films is the picture coming into focus. */
function Bench({ at, ...rest }: Omit<LensesFigureProps, "setup"> & { at: number }) {
  const setup = { object: 22, focalLength: 15, screen: at, opening: 4, half: false };
  return <LensesFigure {...rest} setup={setup} />;
}
const SHARP = imageDistance(22, 15);

export const figure: Mounted = [
  Bench,
  {
    at: SHARP,
    layers: { rays: true, labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onScreen: nothing,
    onObject: nothing,
    onCover: nothing,
  },
];

export const loader: Loader = {
  // The lens and the screen, as the screen slides in to where the picture is sharp.
  view: [270, -8, 260],
  scale: 1,
  frames: 8,
  sweep: ["at", SHARP - 10, SHARP],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "lenses/lenses.css";
