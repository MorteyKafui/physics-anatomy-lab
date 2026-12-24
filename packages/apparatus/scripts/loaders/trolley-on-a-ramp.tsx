import { trolleyRun } from "@pa/physics";

import { TROLLEY_SETUP, TrolleyFigure, type TrolleyFigureProps } from "../../src/trolley-on-a-ramp";
import { nothing, type Loader, type Mounted } from "./loader";

const SLOPE = (9 * Math.PI) / 180;
const RUN = trolleyRun(
  { mass: 0.5, wheels: 0.048, rubbing: 0.003, holding: 0.003 },
  { slope: SLOPE, g: 9.80665 },
  { start: 0.3, push: 0, top: TROLLEY_SETUP.top, bottom: TROLLEY_SETUP.bottom },
);

/** The bench `seconds` into a run: what the loader films is the trolley rolling and its dots. */
const Bench = ({ seconds, ...rest }: Omit<TrolleyFigureProps, "time"> & { seconds: number }) => (
  <TrolleyFigure {...rest} time={() => seconds} />
);

export const figure: Mounted = [
  Bench,
  {
    seconds: 1.05,
    run: RUN,
    slope: SLOPE,
    start: 0.3,
    slabs: 0,
    surface: "wheels",
    hear: () => nothing,
    layers: { marks: true, arrows: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onStart: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The ramp and the trolley, as it rolls and leaves its dots.
  view: [60, 20, 560],
  scale: 1,
  frames: 10,
  sweep: ["seconds", 0, 1.3],
  seconds: 1.6,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "trolley-on-a-ramp/trolley-on-a-ramp.css";
