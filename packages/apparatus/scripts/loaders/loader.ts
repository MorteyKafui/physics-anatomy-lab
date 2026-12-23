/**
 * One loader (loaders.ts): what of its apparatus is in the picture, and what moves. Each experiment
 * and simulation has its own file here, named by its id; adding the file adds the loader.
 */
import type { ComponentType } from "react";

type Slide = {
  /** The parts that move, by the figure's data-part names. */
  part: string;
  /** How far, in drawing units, there and back. */
  by: [number, number];
  seconds: number;
};
type Frames = {
  frames: number;
  /** The setting that changes from the first frame to the last. */
  sweep?: [prop: string, from: number, to: number];
  /** Or the frequency, Hz, of what is filmed over one whole swing, slowed a thousandfold. */
  hertz?: number;
  /** What sets it going. */
  start?: Record<string, unknown>;
  seconds: number;
  /** Plays there and back; otherwise round and round. */
  back: boolean;
};
export type Loader = {
  /** What is seen, in drawing units. */
  view: [x: number, y: number, width: number];
  /** Pixels to a CSS pixel: 2 unless the pictures would be too heavy for a slow phone. */
  scale?: number;
} & (Slide | Frames);

/** The figure at the lab's or the simulation's own starting set-up. */
export type Mounted = readonly [figure: ComponentType<never>, props: Record<string, unknown>];

/** What every live figure is given besides its own settings: running, nothing picked out. */
export const quiet = {
  paused: false,
  pick: null,
  letters: {},
  still: false,
  label: "",
  valueText: "",
};
export const nothing = () => {};
