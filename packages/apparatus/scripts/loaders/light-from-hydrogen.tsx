import { Spectroscope, type SpectroscopeProps } from "../../src/light-from-hydrogen";
import { nothing, type Loader, type Mounted } from "./loader";

export const figure: Mounted = [
  Spectroscope,
  {
    // Hydrogen's lines through a grating of 600 lines in a millimetre, from @pa/physics.
    rays: [
      { id: "3-1", angle: 23.2, wavelength: 656.5, bright: 1 },
      { id: "4-1", angle: 16.96, wavelength: 486.3, bright: 0.45 },
      { id: "5-1", angle: 15.1, wavelength: 434.2, bright: 0.22 },
      { id: "6-1", angle: 14.25, wavelength: 410.3, bright: 0.12 },
      { id: "7-1", angle: 13.78, wavelength: 397.1, bright: 0.06 },
    ],
    angle: 23.2,
    reads: "23.20°",
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onSwing: nothing,
  } satisfies SpectroscopeProps,
];

export const loader: Loader = {
  // The grating, the light that leaves it, and the telescope as it swings.
  view: [330, 60, 350],
  scale: 1,
  frames: 8,
  sweep: ["angle", 42, 10],
  seconds: 2.6,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "light-from-hydrogen/light-from-hydrogen.css";
