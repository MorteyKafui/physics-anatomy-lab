// @pa/apparatus: the Anatomy kit and the figure for every part of every apparatus.
export {
  BENCH_VIEWBOX,
  PENDULUM_LAB_VIEWBOX,
  apartShare,
  PENDULUM_APART_VIEWBOX,
  PendulumBench,
  PendulumPartView,
  partBox,
  slotPoint,
  snapSlot,
  SNAP_RADIUS,
} from "./pendulum-bench";
export type { PendulumBenchProps } from "./pendulum-bench";
export { PENDULUM_ART } from "./pendulum-art";
export type { PendulumArtItem } from "./pendulum-art";
export {
  dialViewBox,
  leadPath,
  OHMS_LAW_LAB_VIEWBOX,
  OHMS_LAW_PARTS,
  OHMS_LAW_VIEWBOX,
  OhmsLawFigure,
  ohmsLawPartBox,
  OhmsLawPartView,
  pjAt,
  terminalAt,
  wirePoint,
} from "./ohms-law-figure";
export type { OhmsLawFigureProps, OhmsLawPart } from "./ohms-law-figure";
export { lensViewBox, Magnifier } from "./magnifier";
export type { MagnifierProps } from "./magnifier";
export { DIAGRAM_VIEWBOX, PendulumDiagram } from "./pendulum-diagram";
export type { PendulumDiagramProps } from "./pendulum-diagram";
// The shelf's art is imported from "@pa/apparatus/shelf-art" by the one screen that draws it.
export type { ShelfDistractor } from "./shelf-art";
