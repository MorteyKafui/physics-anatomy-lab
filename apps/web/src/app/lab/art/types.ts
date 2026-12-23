import type { ReactNode } from "react";

import type { FigureDrawing } from "../snapshot-figure";

/** Where a drawing goes inside another, in that one's units. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * How one experiment's bench is drawn on a report and on a snapshot's sheet. Each experiment's own
 * screens pass theirs in, so a report or a notebook downloads one bench's art and not all of them.
 */
export interface BenchArt {
  /** The drawing's own size, for a frame that keeps its shape. */
  readonly size: { readonly width: number; readonly height: number };
  /** How wide the report prints it, px. */
  readonly reportWidth: number;
  /** Taller than wide, so a snapshot's sheet fits it by its height. */
  readonly tall?: boolean;
  /** Draws it in its place, or nothing if the drawing is another experiment's. */
  readonly draw: (d: FigureDrawing, place: Place) => ReactNode;
}
