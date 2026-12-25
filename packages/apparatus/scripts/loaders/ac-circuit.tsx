import { AcFigure, type AcFigureProps } from "../../src/ac-circuit";
import { nothing, type Loader, type Mounted } from "./loader";

/** The dial at `dial`: what the loader films is it being turned, and the waves closing up. */
function Bench({ dial, ...rest }: Partial<AcFigureProps> & { dial: number }) {
  // Two hundredths of a second across the screen, as on the bench.
  const waves = 0.4 * 25 ** dial;
  const wave = (size: number) => (across: number) => size * Math.sin(2 * Math.PI * waves * across);
  return (
    <AcFigure {...(rest as AcFigureProps)} dial={dial} supply={wave(8.49)} resistor={wave(7.27)} />
  );
}

export const figure: Mounted = [
  Bench,
  {
    // Tuned: 6 V on 20 Ω and the coil's own 3.4 Ω, with the current in step.
    dial: 0.752,
    parts: "all",
    hertz: "225 Hz",
    volts: "6 V",
    amps: "257 mA",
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
  sweep: ["dial", 0.55, 0.752],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "ac-circuit/ac-circuit.css";
