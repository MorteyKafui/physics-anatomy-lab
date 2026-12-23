import { HelmholtzFigure } from "../../src/helmholtz";
import { nothing, quiet, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  HelmholtzFigure,
  {
    ...quiet,
    water: 100,
    frequency: 178,
    temperatureC: 28,
    rate: 0.001,
    layers: { spring: false, plug: true, labels: false },
    onFrequency: nothing,
    onWater: nothing,
    onPlay: nothing,
  },
];

export const loader: Loader = {
  view: [280, 140, 320],
  scale: 1,
  frames: 8,
  hertz: 178,
  seconds: 0.8,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "helmholtz/helmholtz.css";
