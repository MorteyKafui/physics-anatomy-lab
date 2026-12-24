import { LaserFigure } from "../../src/laser-and-slits";
import { nothing, type Loader, type Mounted } from "./loader";

const light = (wavelength: number) => ({
  wavelength,
  count: 2,
  spacing: 0.1e-3,
  width: 0.04e-3,
  distance: 0.4,
  on: true,
});

export const figure: Mounted = [
  LaserFigure,
  {
    light: light(650e-9),
    probe: 0,
    layers: { beam: true, labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onDistance: nothing,
    onSwitch: nothing,
  },
];

export const loader: Loader = {
  // The screen, close to, as the probe slides across its stripes.
  view: [306, 90, 110],
  scale: 1,
  frames: 12,
  sweep: ["probe", -0.014, 0.014],
  seconds: 2.4,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "laser-and-slits/laser-and-slits.css";
