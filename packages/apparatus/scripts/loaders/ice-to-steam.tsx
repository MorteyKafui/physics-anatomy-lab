import { IceFigure, type IceFigureProps } from "../../src/ice-to-steam";
import { nothing, type Loader, type Mounted } from "./loader";

/** With a share of the ice melted: what the loader films is the cubes shrinking into the water. */
function Bench({ melted, ...rest }: Partial<IceFigureProps> & { melted: number }) {
  return (
    <IceFigure
      {...(rest as IceFigureProps)}
      hear={(draw) => {
        draw();
        return nothing;
      }}
      moment={() => ({
        ice: 200 * (1 - melted),
        water: 200 * melted,
        boil: 0,
        phase: 0,
        temperature: "0.0 °C",
        energy: "40.3 kJ",
      })}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    // Half melted: 8.4 kJ to warm 200 g from −20 °C and 33.4 kJ to melt half of it, less the 0.1 kJ or
    // so that comes in from the room for each minute.
    melted: 0.5,
    mass: 200,
    power: "300 W",
    dial: 0.583,
    lagged: false,
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDial: nothing,
  },
];

export const loader: Loader = {
  // The beaker on its heater, close to, as the ice melts.
  view: [250, 130, 280],
  scale: 1,
  frames: 8,
  sweep: ["melted", 0, 0.75],
  seconds: 2.4,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "ice-to-steam/ice-to-steam.css";
