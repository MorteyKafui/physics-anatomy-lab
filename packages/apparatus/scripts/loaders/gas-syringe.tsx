import { gasAmount, gasPressure } from "@pa/physics";

import { SyringeFigure, type SyringeFigureProps } from "../../src/gas-syringe";
import { nothing, type Loader, type Mounted } from "./loader";

const ROOM = { pressure: 101_325, kelvin: 293.15 };
const AMOUNT = gasAmount(ROOM.pressure, 50e-6, ROOM.kelvin);

/** The bench at a volume: what the loader films is the plunger going in and the needle rising. */
const Bench = (props: Omit<SyringeFigureProps, "pressure">) => (
  <SyringeFigure
    {...props}
    pressure={gasPressure(AMOUNT, ROOM.kelvin, props.volume * 1e-6) / 1e3}
  />
);

export const figure: Mounted = [
  Bench,
  {
    volume: 50,
    celsius: 20,
    layers: { labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onVolume: nothing,
    onTap: nothing,
  },
];

export const loader: Loader = {
  // The gauge and the barrel, as the plunger goes in and out.
  view: [50, 20, 440],
  scale: 1,
  frames: 8,
  sweep: ["volume", 50, 25],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "gas-syringe/gas-syringe.css";
