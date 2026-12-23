import { ResonanceTubeFigure } from "../../src/resonance-tube";
import { nothing, quiet, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  ResonanceTubeFigure,
  {
    ...quiet,
    still: true,
    airColumn: 0.16,
    fork: 512,
    temperatureC: 28,
    rate: 0.001,
    layers: { wave: false, air: false, nodes: false, endCorrection: false, labels: false },
    strikes: 0,
    onAirColumn: nothing,
    onStrike: nothing,
  },
];

export const loader: Loader = {
  view: [240, 20, 290],
  scale: 1.5,
  frames: 14,
  sweep: ["airColumn", 0.12, 0.22],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "resonance-tube/resonance-tube.css";
