// The syringe's live figure (Simulations, ADR 0049). Its own entry, so only the simulation that uses
// it downloads the drawing.
export { SYRINGE, SyringeFigure, tintOf } from "./live";
export type { SyringeFigureProps } from "./live";
export { EACH, SLOWED, SyringeInside } from "./inside";
export type { SyringeInsideProps, SyringeInsideWords } from "./inside";
export { crowd, step } from "./molecules";
export type { Hit, Molecule } from "./molecules";
