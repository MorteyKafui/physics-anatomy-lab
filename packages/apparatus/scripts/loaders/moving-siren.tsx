import { heardAt } from "@pa/physics";

import { SIREN_SETUP, SirenFigure, type SirenFigureProps } from "../../src/moving-siren";
import { nothing, type Loader, type Mounted } from "./loader";

const SOUND = 343.2;
const SIREN = { pitch: 700, speed: 115, start: SIREN_SETUP.from };

/** The track `seconds` into a run: what the loader films is the siren going by, its waves with it. */
const Bench = ({ seconds, ...rest }: Omit<SirenFigureProps, "time"> & { seconds: number }) => (
  <SirenFigure {...rest} time={() => seconds} />
);

export const figure: Mounted = [
  Bench,
  {
    seconds: 0.62,
    ...SIREN,
    aside: 25,
    sound: SOUND,
    heard: (t: number) => heardAt(SIREN, { along: 0, aside: 25 }, SOUND, t).pitch,
    gaps: ["", ""],
    hear: () => nothing,
    layers: { waves: true, gaps: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    names: ["", ""],
    words: ["", ""],
    limits: { speed: [0, 300], aside: [5, 45] },
    onSpeed: nothing,
    onAside: nothing,
    onRelease: nothing,
  },
];

export const loader: Loader = {
  // The board from end to end, as the siren goes by.
  view: [60, 0, 600],
  scale: 1,
  frames: 8,
  // Two rings' time, so that the waves run on without a jump.
  sweep: ["seconds", 0.6, 0.6 + (2 * SIREN_SETUP.waves) / 700],
  seconds: 1.8,
  back: false,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "moving-siren/moving-siren.css";
