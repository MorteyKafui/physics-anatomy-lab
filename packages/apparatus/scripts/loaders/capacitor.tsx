import { CapacitorFigure, type CapacitorFigureProps } from "../../src/capacitor";
import { nothing, type Loader, type Mounted } from "./loader";

/** The two plates `gap` mm apart: what the loader films is one drawn away from the other. */
function Bench({ gap, ...rest }: Partial<CapacitorFigureProps> & { gap: number }) {
  return (
    <CapacitorFigure
      {...(rest as CapacitorFigureProps)}
      setup={{ kind: "plates", radius: 10, gap, slab: "air", joined: true, charged: 0.45 }}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    gap: 26,
    hear: (draw: () => void) => {
      draw();
      return nothing;
    },
    moment: () => ({ supply: "200 V", volts: "200 V", amps: "", way: "off" }),
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onGap: nothing,
    onSwitch: nothing,
  },
];

export const loader: Loader = {
  // The plates on their rail, close to, as one slides out and back.
  view: [270, 20, 300],
  scale: 1,
  frames: 8,
  sweep: ["gap", 6, 46],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "capacitor/capacitor.css";
