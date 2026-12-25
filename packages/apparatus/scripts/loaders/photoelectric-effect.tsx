import { PhotoFigure, type PhotoFigureProps } from "../../src/photoelectric-effect";
import { nothing, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  PhotoFigure,
  {
    // 400 nm and 5 mW on sodium, with nothing in the electrons' way.
    wavelength: 400,
    bright: 0.5,
    plate: "sodium",
    collector: "sodium",
    volts: "2.00 V",
    dial: 0.7,
    current: "183.7 nA",
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDial: nothing,
  } satisfies PhotoFigureProps,
];

export const loader: Loader = {
  // The tube with the light coming into it, as the lamp grows brighter.
  view: [270, 130, 300],
  scale: 1,
  frames: 8,
  sweep: ["bright", 0.05, 0.9],
  seconds: 2.4,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "photoelectric-effect/photoelectric-effect.css";
