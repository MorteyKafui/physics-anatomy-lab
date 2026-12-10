// @pa/apparatus: the Anatomy kit and the figure for every part of every apparatus.
export {
  BENCH_VIEWBOX,
  PENDULUM_CARD_VIEWBOX,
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
export {
  CIRCUIT_FIGURE,
  CIRCUIT_VIEWBOX,
  CircuitBench,
  jockeyPoint,
  TERMINAL_POINTS,
  terminalPoint,
  WIRE,
  wireX,
} from "./circuit-bench";
export type { CircuitBenchProps } from "./circuit-bench";
export {
  benchX,
  EyeView,
  OPTICAL_VIEWBOX,
  OpticalBench,
  PinsBench,
  RULE,
  ScreenFace,
} from "./optical-bench";
export type {
  EyeViewProps,
  OpticalBenchProps,
  PinsBenchProps,
  ScreenFaceProps,
} from "./optical-bench";
export { CALORIMETER_VIEWBOX, Calorimeter, ThermometerTrace, TRACE_VIEWBOX } from "./calorimeter";
export type { CalorimeterProps, ThermometerTraceProps } from "./calorimeter";
export { HOT_SOLID_VIEWBOX, HotSolidBench } from "./hot-solid-bench";
export type { HotSolidBenchProps } from "./hot-solid-bench";
export { DIAGRAM_VIEWBOX, PendulumDiagram } from "./pendulum-diagram";
export type { PendulumDiagramProps } from "./pendulum-diagram";
// The shelf's art is imported from "@pa/apparatus/shelf-art" by the one screen that draws it.
export type { ShelfDistractor } from "./shelf-art";
