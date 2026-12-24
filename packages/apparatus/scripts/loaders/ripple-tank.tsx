import type { Tank } from "@pa/physics";

import { MAKERS, RippleFigure, type RippleFigureProps } from "../../src/ripple-tank";
import { nothing, quiet, type Loader, type Mounted } from "./loader";

/** Two dippers in clear water: what the loader films is their rings going out and meeting. */
const TANK: Tank = {
  frequency: 9,
  depth: 0.008,
  from: {
    kind: "dippers",
    at: [
      [MAKERS.dippers, 0.03],
      [MAKERS.dippers, -0.03],
    ],
  },
};

export const figure: Mounted = [
  RippleFigure,
  {
    ...quiet,
    still: true,
    tank: TANK,
    on: true,
    speed: "9.0 Hz",
    cork: [0.1, -0.05],
    rate: 0.1,
    layers: { rays: false, ruler: false, labels: false },
    words: { waves: () => "", measured: () => "" },
    handles: [],
    onMove: nothing,
    onNudge: nothing,
    onMotor: nothing,
    moment: 0,
  } satisfies RippleFigureProps & Record<string, unknown>,
];

export const loader: Loader = {
  // The bridge, its motor and the water beside it.
  view: [44, 90, 440],
  scale: 1,
  frames: 8,
  // One whole wave, so that it runs on without a jump.
  sweep: ["moment", 0, 2 * Math.PI],
  seconds: 1.2,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "ripple-tank/ripple-tank.css";
