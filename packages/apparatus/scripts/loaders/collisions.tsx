import { gliderRun } from "@pa/physics";

import { COLLISION_SETUP, CollisionFigure, type CollisionFigureProps } from "../../src/collisions";
import { nothing, type Loader, type Mounted } from "./loader";

const { long, glider, places } = COLLISION_SETUP;
const RUN = gliderRun(
  { masses: [0.4, 0.2] },
  { from: glider / 2, to: long - glider / 2, drag: 0.004, tilt: 0, g: 9.80665 },
  { places, speeds: [0.6, 0], length: glider, giveBack: 0.97 },
);

/** The bench `seconds` into a run: what the loader films is one glider sending the other off. */
const Bench = ({ seconds, ...rest }: Omit<CollisionFigureProps, "time"> & { seconds: number }) => (
  <CollisionFigure {...rest} time={() => seconds} />
);

export const figure: Mounted = [
  Bench,
  {
    seconds: 1.5,
    run: RUN,
    speeds: [0.6, 0],
    masses: [0.4, 0.2],
    slabs: [2, 0],
    bumper: "spring",
    hear: () => nothing,
    layers: { marks: true, speeds: false, momenta: false, centre: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    names: ["", ""],
    words: ["", ""],
    limits: [
      [0.2, 1],
      [-1, 1],
    ],
    onSpeed: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The track and its gliders, as one hits the other.
  view: [60, 0, 600],
  scale: 1,
  frames: 10,
  sweep: ["seconds", 0, 1.8],
  seconds: 1.8,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "collisions/collisions.css";
