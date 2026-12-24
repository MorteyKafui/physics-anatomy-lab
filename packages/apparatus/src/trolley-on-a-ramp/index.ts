// The trolley's live figure (Simulations, ADR 0049). Its own entry, so only the simulation that uses it
// downloads the drawing.
export { PULL_SETUP, TROLLEY_SETUP, TrolleyFigure } from "./live";
export type { TrolleyFigureProps, TrolleySurface } from "./live";
export { TrolleyInside, type TrolleyInsideProps } from "./inside";
export { PulledInside, type PulledInsideProps } from "./pulled-inside";
