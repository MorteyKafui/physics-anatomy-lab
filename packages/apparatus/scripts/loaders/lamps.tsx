import { lampReadings, visibleLight } from "@pa/physics";

import { LampsFigure, type LampsFigureProps } from "../../src/lamps";
import { nothing, type Loader, type Mounted } from "./loader";

const LAMP = { volts: 6, amps: 0.06, temperature: 2300 };
const setup = { cells: 4, lamps: 2, join: "parallel", open: false, out: [] } as const;

/** The bench with cells of `emf` volts: what the loader films is the lamps coming up. */
function Bench({ emf, ...rest }: Partial<LampsFigureProps> & { emf: number }) {
  const r = lampReadings({ lamp: LAMP, ...setup, emf, internalResistance: 0.25 });
  const glow = r.each.map(({ temperature }) => ({
    temperature,
    light: visibleLight(temperature, LAMP.temperature),
  }));
  return (
    <LampsFigure
      {...(rest as LampsFigureProps)}
      setup={setup}
      probe="lamp"
      glow={glow}
      amps={r.main}
      volts={r.each[0]!.volts}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    emf: 1.5,
    layers: { voltmeter: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    valueText: "",
    onCells: nothing,
    onLamp: nothing,
    onSwitch: nothing,
  },
];

export const loader: Loader = {
  // The two lamps, close to, as they come up to full light and die away.
  view: [90, 130, 260],
  scale: 1,
  frames: 8,
  sweep: ["emf", 0.3, 1.5],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "lamps/lamps.css";
