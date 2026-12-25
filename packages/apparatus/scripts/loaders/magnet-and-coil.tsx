import { CoilFigure, type CoilFigureProps } from "../../src/magnet-and-coil";
import { nothing, type Loader, type Mounted } from "./loader";

/**
 * The magnet at `place`: what the loader films is it going into the coil, and the needle's kick, to
 * the left with the north pole first.
 */
function Bench({ place, ...rest }: Partial<CoilFigureProps> & { place: number }) {
  return (
    <CoilFigure
      {...(rest as CoilFigureProps)}
      hear={(draw) => {
        draw();
        return nothing;
      }}
      moment={() => ({ place, angle: 0, needle: place / 110, top: "highest 16.2 mA" })}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    place: -34,
    setup: { kind: "push", turns: 300, deep: 3, south: false, open: false },
    scale: { unit: "mA", most: "80" },
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDrag: nothing,
  },
];

export const loader: Loader = {
  // The coil with the magnet going into it, close to, and the meter under them.
  view: [230, 60, 270],
  scale: 1,
  frames: 8,
  sweep: ["place", -70, -25],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "magnet-and-coil/magnet-and-coil.css";
