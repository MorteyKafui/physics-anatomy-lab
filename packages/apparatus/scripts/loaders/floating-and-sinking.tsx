import { FloatFigure, type FloatFigureProps } from "../../src/floating-and-sinking";
import { nothing, type Loader, type Mounted } from "./loader";

/** The block let down by `depth`: what the loader films is it going into the water. */
function Bench({ depth, ...rest }: Partial<FloatFigureProps> & { depth: number }) {
  return (
    <FloatFigure
      {...(rest as FloatFigureProps)}
      setup={{
        material: "aluminium",
        liquid: "water",
        height: 4,
        depth,
        under: Math.min(4, depth),
        slack: false,
      }}
    />
  );
}

export const figure: Mounted = [
  Bench,
  {
    // Half under: 3.81 N, less the weight of 72 cm³ of water.
    depth: 2,
    newtons: "3.11 N",
    grams: "71.9 g",
    labels: false,
    pick: null,
    letters: {},
    label: "",
    onDrag: nothing,
  },
];

export const loader: Loader = {
  // The beaker and the block that goes into it.
  view: [150, 250, 320],
  scale: 1,
  frames: 8,
  sweep: ["depth", 0, 6],
  seconds: 2.2,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "floating-and-sinking/floating-and-sinking.css";
