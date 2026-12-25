import { WireFigure, type WireFigureProps } from "../../src/force-on-a-wire";
import { nothing, type Loader, type Mounted } from "./loader";

/** The wire at `angle` to the field: what the loader films is the card turning in the gap. */
function Bench({ angle, ...rest }: Partial<WireFigureProps> & { angle: number }) {
  return (
    <WireFigure
      {...(rest as WireFigureProps)}
      setup={{ gap: 4, wire: 3, angle, current: 4, swapped: false, force: 0 }}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    angle: 90,
    grams: "0.80 g",
    amps: "4.0 A",
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onTurn: nothing,
  },
];

export const loader: Loader = {
  // The magnets on the pan with the card between them, close to, as it turns.
  view: [250, 130, 270],
  scale: 1,
  frames: 8,
  sweep: ["angle", 90, 20],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "force-on-a-wire/force-on-a-wire.css";
