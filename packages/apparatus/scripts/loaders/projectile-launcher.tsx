import { fly, type Launch } from "@pa/physics";

import { LauncherFigure } from "../../src/projectile-launcher";
import { nothing, type Loader, type Mounted } from "./loader";

const launch: Launch = {
  ball: { mass: 0.0642, diameter: 0.025 },
  speed: 3.6,
  angle: (55 * Math.PI) / 180,
  height: 0.2,
  g: 9.80665,
  air: 0,
};
const flight = fly(launch);

export const figure: Mounted = [
  LauncherFigure,
  {
    flight,
    noAir: flight,
    angle: 55,
    angles: [0, 80],
    height: 0.2,
    tray: null,
    target: null,
    met: null,
    earlier: () => [],
    forces: () => ({ weight: 0, drag: { x: 0, y: 0 }, acceleration: { x: 0, y: 0 } }),
    says: () => [],
    diameter: 0.025,
    ball: "steel",
    // In flight, for the card; the loader turns the barrel instead.
    time: () => flight.landing.t * 0.72,
    hear: () => nothing,
    layers: {
      path: true,
      noAir: false,
      arrows: false,
      forces: false,
      acceleration: false,
      numbers: false,
      earlier: false,
      labels: false,
    },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onAngle: nothing,
    onLaunch: nothing,
  },
];

export const loader: Loader = {
  // The launcher, close to, aiming up and down.
  view: [0, 255, 190],
  scale: 1.25,
  frames: 12,
  sweep: ["angle", 20, 60],
  // No path while it turns: that one belongs to a single aim.
  start: {
    layers: {
      path: false,
      noAir: false,
      arrows: false,
      forces: false,
      acceleration: false,
      numbers: false,
      earlier: false,
      labels: false,
    },
  },
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "projectile-launcher/projectile-launcher.css";
