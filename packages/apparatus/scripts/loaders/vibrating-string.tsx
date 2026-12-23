import { SonometerFigure } from "../../src/sonometer";
import { nothing, quiet, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  SonometerFigure,
  {
    ...quiet,
    mu: 0.000605,
    load: 2.5,
    length: 0.39,
    fork: 256,
    rate: 0.001,
    layers: { enlarged: true, nodes: false, travelling: false, labels: false },
    strikes: 0,
    plucks: 0,
    onLength: nothing,
    onStrike: nothing,
  },
];

export const loader: Loader = {
  view: [168, 14, 236],
  scale: 1.25,
  frames: 12,
  // The wire's own note: half the length, and the speed of a wave on it.
  hertz: Math.sqrt((2.5 * 9.78) / 0.000605) / (2 * 0.39),
  start: { plucks: 1 },
  seconds: 0.9,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "sonometer/sonometer.css";
