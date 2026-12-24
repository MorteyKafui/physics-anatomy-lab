import { SpringFigure } from "../../src/mass-on-a-spring";
import { nothing, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  SpringFigure,
  {
    spring: { load: 0.2, stiffness: 25, springMass: 0.02, decay: 40 },
    join: "one",
    brake: "none",
    can: false,
    g: 9.80665,
    pull: 0,
    pullMax: 0.05,
    time: () => null,
    hear: () => nothing,
    layers: {
      rest: false,
      stretch: false,
      forces: false,
      velocity: false,
      acceleration: false,
      labels: false,
    },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onPull: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The load, close to, going down and up.
  view: [80, 250, 300],
  scale: 1,
  frames: 12,
  sweep: ["pull", -0.03, 0.03],
  seconds: 0.9,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "mass-on-a-spring/mass-on-a-spring.css";
