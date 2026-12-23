import { MIXTURES_DRAWING, MixturesDrawing } from "../mixtures/drawing";
import type { BenchArt } from "./types";

/** The calorimeter's bench, for both mixtures experiments. */
export const MIXTURES_ART: BenchArt = {
  size: MIXTURES_DRAWING,
  reportWidth: 440,
  draw: (d, place) =>
    (d.kind === "calorimeter" || d.kind === "hot-solid") && <MixturesDrawing d={d} place={place} />,
};
