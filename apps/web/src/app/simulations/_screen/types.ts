import type { SimSounds } from "@pa/audio";
import type { ReactNode } from "react";

import type { NumberSpec, Prompt } from "./logic";
import type { Walk } from "./walk";

/**
 * One simulation, as the shared screen (design/mockups/Simulation.dc.html) needs it: its figure,
 * controls, layers, readings, graph, prompts and words. Every simulation is one of these; a
 * feature added to the screen reaches them all (ADR 0049).
 */

export interface NumberControl<S> {
  readonly kind: "number";
  readonly id: string;
  /** "Load on the hanger, M". */
  readonly label: string;
  /** "kg", shown after the value. */
  readonly unit: string;
  /** "kilograms", for screen readers. */
  readonly unitName: string;
  readonly spec: NumberSpec;
  readonly get: (s: S) => number;
  readonly set: (s: S, value: number) => S;
}

export interface ChoiceControl<S> {
  readonly kind: "choice";
  readonly id: string;
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  /** Shown after the choices, such as "Hz". */
  readonly unit?: string;
  /** A line under the choices, such as the wire's μ. */
  readonly note?: (s: S) => string;
  readonly get: (s: S) => string;
  readonly set: (s: S, value: string) => S;
}

/** A button that does something to the apparatus: "Strike the fork". */
export interface ActionControl {
  readonly kind: "action";
  readonly id: string;
  readonly label: string;
}

export type Control<S> = NumberControl<S> | ChoiceControl<S> | ActionControl;

export interface Layer {
  readonly id: string;
  readonly label: string;
  /** On when the simulation opens. */
  readonly on: boolean;
}

export interface LegendEntry {
  /** The part's group in the figure. */
  readonly group: string;
  readonly letter: string;
  readonly label: string;
}

export interface Reading {
  readonly id: string;
  /** The quantity and its formula: "Wave speed, v = √(T/μ)". */
  readonly label: string;
  readonly value: string;
  /** A sentence rather than a number, in the topic's colour. */
  readonly status?: boolean;
}

export interface Graph {
  readonly title: string;
  readonly caption: string;
  /** The whole graph in words, for a screen reader. */
  readonly label: string;
  readonly xLabel: string;
  readonly yLabel: string;
  readonly xMax: number;
  readonly yMax: number;
  /** The line, in data units, drawn clipped to the axes. */
  readonly line: readonly (readonly [number, number])[];
  /** Where the apparatus is now. */
  readonly point: readonly [number, number];
}

export interface TryThis<S> extends Prompt<S> {
  readonly text: string;
  /** What the visitor found, and why, said when they get there. */
  readonly why: (now: S) => string;
}

/** What the screen hands the figure. */
export interface FigureContext<S> {
  readonly state: S;
  readonly set: (next: S) => void;
  readonly layers: Readonly<Record<string, boolean>>;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  /** Seconds of the apparatus's time per real second. */
  readonly rate: number;
  readonly paused: boolean;
  /** Reduced motion: draw still. */
  readonly still: boolean;
  /** How many times each action has been pressed. */
  readonly actions: Readonly<Record<string, number>>;
  /** Letters of the legend, by group. */
  readonly letters: Readonly<Record<string, string>>;
  /** The sound player, or null while sound is off or before the visitor's first press. */
  readonly sounds: SimSounds | null;
  /** Say something to a screen reader (and show it under the figure). */
  readonly say: (text: string) => void;
  /** Press an action, as its button does. */
  readonly act: (id: string) => void;
}

export interface Simulation<S> {
  readonly id: string;
  readonly name: string;
  /** "on a sonometer". */
  readonly subtitle: string;
  /** Its topic's colour, a token: "var(--pa-topic-waves)". */
  readonly colour: string;
  readonly initial: S;
  readonly controls: readonly Control<S>[];
  readonly layers: readonly Layer[];
  readonly legend: readonly LegendEntry[];
  readonly readings: (s: S) => readonly Reading[];
  readonly graph: (s: S) => Graph;
  readonly prompts: readonly TryThis<S>[];
  /** "Where the model breaks": every simulation has one, in its own walk.ts. */
  readonly walk: Walk<S>;
  readonly why: string;
  /** A line beside the time controls. */
  readonly timeNote: string;
  /** The rates the time controls offer, fastest first. Real time, 1/100 and 1/1000. */
  readonly rate: number;
  /** The plate's hint and live readout, under the figure. */
  readonly hint: string;
  readonly readout: (s: S) => string;
  /** The matching practical, when there is one. */
  readonly related?: { readonly href: string; readonly name: string };
  /** The share link: the state as text, and back (each value checked). */
  readonly encode: (s: S) => Record<string, string>;
  readonly decode: (query: string, initial: S) => S;
  /** Two states the "Try this" history counts as one. */
  readonly same: (a: S, b: S) => boolean;
  readonly figure: (ctx: FigureContext<S>) => ReactNode;
}
