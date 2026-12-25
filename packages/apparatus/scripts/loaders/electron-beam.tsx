import { BeamFigure, type BeamFigureProps } from "../../src/electron-beam";
import { nothing, type Loader, type Mounted } from "./loader";

/** 2 kV on the gun and 0.6 kV on the plates, from @pa/physics. */
const PATH = [
  [0, 0],
  [20, 0.56],
  [40, 2.23],
  [60, 5.01],
  [80, 8.91],
  [100, 13.91],
  [100, 13.92],
] as const;

/** The plates at a share of that: what the loader films is the beam bending up. */
function Bench({ share, ...rest }: Partial<BeamFigureProps> & { share: number }) {
  return (
    <BeamFigure
      {...(rest as BeamFigureProps)}
      path={PATH.map(([x, y]) => [x, y * share] as const)}
      dials={{ gun: 0.333, plates: 0.5 + 0.15 * share, current: 0.5 }}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    share: 1,
    shows: { gun: "2.0 kV", plates: "0.60 kV", current: "0.00 A" },
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDial: nothing,
  },
];

export const loader: Loader = {
  // The bulb between its coils, with the beam on the screen.
  view: [320, 20, 330],
  scale: 1,
  frames: 8,
  sweep: ["share", -1, 1],
  seconds: 2.4,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "electron-beam/electron-beam.css";
