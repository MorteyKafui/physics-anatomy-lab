import { ASTRONOMICAL_UNIT, orbitFrom, SUN_GM, YEAR } from "@pa/physics";

import { OrbitFigure } from "../../src/planets-and-orbits";
import { nothing, type Loader, type Mounted } from "./loader";

const orbit = orbitFrom({ gm: SUN_GM, distance: ASTRONOMICAL_UNIT, speed: 25000 });
const turn = orbit.period! / YEAR;

export const figure: Mounted = [
  OrbitFigure,
  {
    orbit,
    metres: ASTRONOMICAL_UNIT,
    seconds: YEAR,
    star: 1,
    reach: 1.12,
    leaves: Infinity,
    time: () => null,
    moment: turn * 0.36,
    hear: () => nothing,
    layers: { path: true, areas: true, arrows: false, labels: false },
    pick: null,
    letters: {},
    words: { unit: "AU", scale: "" },
    label: "",
    valueText: "",
    speed: 25,
    speeds: [15, 90],
    onSpeed: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The planet on its way across the near side of the star and back.
  view: [150, 60, 520],
  scale: 1,
  frames: 14,
  sweep: ["moment", turn * 0.6, turn * 0.96],
  start: { layers: { path: true, areas: false, arrows: false, labels: false } },
  seconds: 2.6,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "planets-and-orbits/planets-and-orbits.css";
