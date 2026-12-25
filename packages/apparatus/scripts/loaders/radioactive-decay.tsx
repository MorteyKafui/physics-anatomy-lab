import { DecayFigure, type DecayFigureProps } from "../../src/radioactive-decay";
import { nothing, type Loader, type Mounted } from "./loader";

/** What the loader films is the tube sliding toward the source, with a little flying off it. */
function Bench(props: Partial<DecayFigureProps>) {
  return (
    <DecayFigure
      {...(props as DecayFigureProps)}
      hear={(draw) => {
        draw();
        return nothing;
      }}
      moment={() => ({ counts: "133", rate: "6.8 /s", active: 0.5, phase: 0.9 })}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    distance: 3,
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onSlide: nothing,
  },
];

export const loader: Loader = {
  // The source and the end of the tube.
  view: [330, 40, 330],
  scale: 1,
  frames: 8,
  sweep: ["distance", 7, 2],
  seconds: 2.4,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "radioactive-decay/radioactive-decay.css";
