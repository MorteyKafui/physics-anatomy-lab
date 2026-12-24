// The laser and slits' live figure (Simulations, ADR 0049). Its own entry, so only the simulation
// that uses it downloads the drawing.
export { LASER_SETUP, LaserFigure, SLOWED } from "./live";
export type { LaserFigureProps } from "./live";
export { ScreenInside } from "./inside";
export type { ScreenInsideProps, ScreenInsideWords } from "./inside";
export { BEAM, brightness, colourOf, GAP_SHARE, slitsOf } from "./light";
export type { Light } from "./light";
