import { GlassFigure, type GlassFigureProps } from "../../src/glass-and-prism";
import { nothing, type Loader, type Mounted } from "./loader";

/** The prism with white light at an angle: what the loader films is the colours fanning round. */
const Bench = ({ angle, ...rest }: Omit<GlassFigureProps, "setup"> & { angle: number }) => (
  <GlassFigure
    {...rest}
    setup={{ shape: "prism", angle, material: "flint", light: "white", round: "air" }}
  />
);

export const figure: Mounted = [
  Bench,
  {
    angle: 60,
    layers: { labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onAngle: nothing,
    onNext: nothing,
  },
];

export const loader: Loader = {
  // The prism and the colours that leave it, as the ray box turns.
  view: [170, 110, 400],
  scale: 1,
  frames: 8,
  sweep: ["angle", 50, 75],
  seconds: 2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "glass-and-prism/glass-and-prism.css";
