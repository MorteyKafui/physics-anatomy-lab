import { heardAt } from "@pa/physics";

import { DOPPLER_SETUP, DopplerFigure, type DopplerFigureProps } from "../../src/doppler-effect";
import { nothing, type Loader, type Mounted } from "./loader";

const [SOUND, PITCH, SPEED, FROM, ASIDE] = [343.2, 700, 115, -80, 25];

/** The track `seconds` into a run: what the loader films is the siren going by, its waves with it. */
const Bench = ({ seconds, ...rest }: Omit<DopplerFigureProps, "time"> & { seconds: number }) => (
  <DopplerFigure {...rest} time={() => seconds} />
);

export const figure: Mounted = [
  Bench,
  {
    seconds: 0.62,
    pitch: PITCH,
    siren: { from: FROM, speed: SPEED },
    faces: 1,
    microphone: { from: 0, speed: 0 },
    aside: ASIDE,
    sound: SOUND,
    heard: (t: number) =>
      heardAt({ pitch: PITCH, speed: SPEED, start: FROM }, { along: 0, aside: ASIDE }, SOUND, t)
        .pitch,
    gaps: ["", ""],
    hear: () => nothing,
    layers: { waves: true, gaps: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    handles: [],
    onHandle: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The board from end to end, as the siren goes by.
  view: [60, 0, 600],
  scale: 1,
  frames: 8,
  // Two rings' time, so that the waves run on without a jump.
  sweep: ["seconds", 0.6, 0.6 + (2 * DOPPLER_SETUP.waves) / PITCH],
  seconds: 1.8,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "doppler-effect/doppler-effect.css";
