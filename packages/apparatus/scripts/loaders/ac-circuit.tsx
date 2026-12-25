import { AcFigure, type AcFigureProps } from "../../src/ac-circuit";
import { nothing, type Loader, type Mounted } from "./loader";

/** The dial at `dial`: what the loader films is it being turned, and the waves closing up. */
function Bench({ dial, ...rest }: Partial<AcFigureProps> & { dial: number }) {
  const waves = 1.6 + dial * 3;
  const wave = (size: number, late: number) => (across: number) =>
    size * Math.sin(2 * Math.PI * waves * across - late);
  return (
    <AcFigure
      {...(rest as AcFigureProps)}
      dial={dial}
      supply={wave(8.5, 0)}
      resistor={wave(6, 0.6 - dial)}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    dial: 0.5,
    parts: "all",
    hertz: "100 Hz",
    volts: "6 V",
    amps: "46 mA",
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDial: nothing,
  },
];

export const loader: Loader = {
  // The oscilloscope and what is under it, as the dial turns.
  view: [250, 50, 300],
  scale: 1,
  frames: 8,
  sweep: ["dial", 0.35, 0.75],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "ac-circuit/ac-circuit.css";
