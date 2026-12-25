import { ElectricFieldFigure, type ElectricFieldFigureProps } from "../../src/electric-field";
import { nothing, type Loader, type Mounted } from "./loader";

/** Two spheres with `q` and −`q` on them: what the loader films is their charge coming up. */
function Bench({ q, ...rest }: Partial<ElectricFieldFigureProps> & { q: number }) {
  return (
    <ElectricFieldFigure
      {...(rest as ElectricFieldFigureProps)}
      setup={{
        spheres: [
          { x: -7, y: -2, q },
          { x: 7, y: -2, q: -q },
        ],
        plates: null,
        probe: { x: 0, y: 3 },
      }}
    />
  );
}

export const figure: Mounted = [
  Bench,
  { q: 8, supply: "", labels: false, pick: null, letters: {}, label: "", onMove: nothing },
];

export const loader: Loader = {
  // The two spheres and the probe, close to, as the charge comes and goes.
  view: [150, 110, 340],
  scale: 1,
  frames: 8,
  sweep: ["q", 0, 10],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "electric-field/electric-field.css";
