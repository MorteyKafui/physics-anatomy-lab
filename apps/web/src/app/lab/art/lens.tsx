import { LENS_DRAWING, LensDrawing } from "../lens/drawing";
import type { BenchArt } from "./types";

/** The optical bench, for both lens experiments. */
export const LENS_ART: BenchArt = {
  size: LENS_DRAWING,
  reportWidth: 440,
  draw: (d, place) =>
    (d.kind === "optical" || d.kind === "pins") && <LensDrawing d={d} place={place} />,
};
