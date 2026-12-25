import type { SimSounds } from "@pa/audio";
import type { ReactNode } from "react";

import type { RunClock } from "./clock";
import type { NumberSpec, Prompt } from "./logic";
import type { Puzzle } from "./puzzle";
import type { Walk } from "./walk";

/**
 * One simulation, as the shared screen (design/mockups/redesign/sims.html, ADR 0061) needs it: the
 * question it asks, its apparatus, what can be changed, the tools to pick up, its graph, and
 * something to find. Every simulation is one of these; a feature added to the screen reaches them
 * all (ADR 0049), and a new one cannot leave a part out: TypeScript and
 * test/simulation-catalogue.test.ts ask for each.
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
  /** Values one press away, such as the school set of forks. Any other can still be typed. */
  readonly presets?: { readonly label: string; readonly values: readonly number[] };
  /** A line under the control, such as the fork's wavelength. */
  readonly note?: (s: S) => string;
  /** Only while this is so, for what belongs to a part that may not be there. */
  readonly when?: (s: S) => boolean;
  readonly get: (s: S) => number;
  readonly set: (s: S, value: number) => S;
}

export interface ChoiceControl<S> {
  readonly kind: "choice";
  readonly id: string;
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  /** Set for long names: two to a row, each as tall as its words need. */
  readonly long?: boolean;
  /** A line under the choices, such as the wire's μ. */
  readonly note?: (s: S) => string;
  /** Only while this is so, for what belongs to a part that may not be there. */
  readonly when?: (s: S) => boolean;
  readonly get: (s: S) => string;
  readonly set: (s: S, value: string) => S;
}

export type Control<S> = NumberControl<S> | ChoiceControl<S>;

/** A button that does something to the apparatus: "Strike the fork". The first is the main one. */
export interface Action<S = never> {
  readonly id: string;
  /** A function where it says what a press will do now: "Close the switch". */
  readonly label: string | ((s: S) => string);
  /**
   * What it does, where that is a change to the set-up and nothing else. Without it the figure is told
   * of the press (`FigureContext.actions`). `said` is told of the set-up it made.
   */
  readonly set?: (s: S) => S;
  readonly said?: (s: S) => string;
  /** True while there is nothing for it to do. */
  readonly off?: (s: S) => boolean;
  /** Set for a button in the tray at the foot of the stage; `on` while what it brings is there. */
  readonly tray?: { readonly does: string; readonly on?: (s: S) => boolean };
  /** Kept back until this prompt is found, where the button would give the answer away. */
  readonly after?: string;
  /**
   * For what is done to a run as it goes, such as turning gravity off: it changes the set-up from that
   * moment on, and the run goes on. Pressed before, it is let go first. `Simulation.same` must take
   * the two set-ups for one, and `Run.again` puts it back.
   */
  readonly during?: {
    readonly set: (s: S, time: number) => S;
    readonly done: (s: S) => boolean;
    /** On the button once it is done: "Gravity is off". */
    readonly after: string;
    readonly said: string;
  };
}

/** Something drawn on the apparatus that can be switched on and off. */
export interface Layer {
  readonly id: string;
  readonly label: string;
  /** On when the simulation opens. */
  readonly on: boolean;
  /** Layers shown in the same place, which are put away when this one is picked up. */
  readonly instead?: readonly string[];
  /**
   * A tool to pick up: its button is in the tray at the foot of the stage, not in the panel's
   * list. `does` is its tip.
   */
  readonly tool?: { readonly icon: "meter" | "ruler" | "waves"; readonly does: string };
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

/** A formula, said in words, and worked out with the visitor's numbers. */
export interface Formula {
  /** In words anyone can follow: "Its mass, times how fast it moves". */
  readonly says: string;
  /** "f′ = f × c ÷ (c − vₛ)". */
  readonly formula: string;
  /** "= 700 × 343.2 ÷ (343.2 − 30) = 767 Hz". */
  readonly worked: string;
}

/**
 * What happens with the set-up as it is: its formulas, the same with the numbers in, what each
 * quantity does, and why.
 */
export interface Happens {
  /** The case in a few words: "Siren coming, microphone still". */
  readonly title: string;
  readonly formulas: readonly [Formula, ...Formula[]];
  readonly rows: readonly {
    readonly id: string;
    /** "Wavelength, λ". */
    readonly name: string;
    /** "49.0 cm → 44.7 cm". */
    readonly value: string;
    /** "shorter", "the same"; left out where nothing is compared. */
    readonly change?: string | undefined;
  }[];
  readonly why: string;
}

/**
 * Set-ups with a name, one press away: "At 2F". The one the apparatus is in is lit, however the
 * visitor came to it.
 */
export interface Cases<S> {
  /** "Where the slide stands". */
  readonly label: string;
  readonly options: readonly {
    readonly id: string;
    readonly label: string;
    /** Changes only what the case is about, and never finds the answer for the visitor. */
    readonly set: (s: S) => S;
    /** This one alone is kept back, until this prompt is found. */
    readonly after?: string;
  }[];
  /** The case a set-up is in, if any. */
  readonly now: (s: S) => string | undefined;
  /** Kept back until this prompt is found, where a case would find it for the visitor. */
  readonly after?: string;
  /** A line under them, such as why one of them cannot be had with this set-up; nothing if empty. */
  readonly note?: (s: S) => string;
}

/** A graph under the stage. It follows the apparatus, and "Record this" drops points on it. */
export interface Graph<S> {
  readonly id: string;
  /** Its button's name, where a simulation has more than one: "Against 1/l". */
  readonly name: string;
  /** Offered only while this is so, for a graph of one circuit among many. Never the first graph. */
  readonly when?: (s: S) => boolean;
  readonly title: string;
  readonly xLabel: string;
  readonly yLabel: string;
  readonly xMin?: number;
  readonly xMax: number;
  /** At most this many marks along it, for what comes only in whole numbers. */
  readonly xTicks?: number;
  /** The top of the axis; a function where some set-ups go far above the rest. */
  readonly yMax: number | ((s: S) => number);
  /** The bottom of the axis, 0 unless it goes below, as volts do. */
  readonly yMin?: (s: S) => number;
  /** The model's line, in data units, drawn clipped to the axes. */
  readonly line: (s: S) => readonly (readonly [number, number])[];
  /**
   * True when the line is something to reach, such as every place a load balances: the apparatus is
   * off it until the visitor brings it there. Otherwise the apparatus is always on the line.
   */
  readonly goal?: boolean;
  /** Where the apparatus is. A recorded set-up is drawn where it was. */
  readonly point: (s: S) => readonly [number, number];
  /**
   * What the line depends on. A point recorded with another line is drawn hollow, so points off
   * the line are never a puzzle.
   */
  readonly curve: (s: S) => string;
  readonly caption: (s: S) => string;
  /** The whole graph in words, for a screen reader. */
  readonly label: (s: S) => string;
}

/** One line of a graph against time. */
export interface TrackLine<S> {
  /** In the graph's key, where there is more than one line. */
  readonly name: string;
  /** The model's value `t` seconds after it was let go; NaN once the run is over. */
  readonly at: (s: S, t: number) => number;
}

/** A graph against time, drawn as the apparatus moves. */
export interface Track<S> {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly yLabel: string;
  readonly lines: readonly [TrackLine<S>, ...TrackLine<S>[]];
  /** The lowest and highest value on the axis, which hold everything the run does. */
  readonly range: (s: S) => readonly [number, number];
  /** The whole graph in words, for a screen reader. */
  readonly label: (s: S) => string;
  /** Its lines are shares of one thing, such as energy, so they can be seen as bars too. */
  readonly bars?: boolean;
  /** Under the bars, what they add up to: "Together". Left out where a line of its own says so. */
  readonly sum?: string;
}

/**
 * A simulation whose apparatus is let go and moves by itself. The screen brings the button that lets
 * it go and takes hold of it again, Pause, Step, the seconds gone by, and the graphs that draw
 * themselves. Changing anything takes hold of it again: a run is always of one set-up.
 */
export interface Run<S> {
  /** "Let go" and "Hold it again", on the main button. */
  readonly release: string;
  readonly hold: string;
  /** What is said when it is let go. */
  readonly said: string;
  /** For a run that stops by itself: when, in seconds, and what is said as it does. */
  readonly ends?: { readonly at: (s: S) => number; readonly said: (s: S) => string };
  /** Seconds that Step moves on by, and seconds across the graph, which may depend on the set-up. */
  readonly step: number;
  readonly span: number | ((s: S) => number);
  /**
   * For what takes too long to watch in seconds, such as a planet's year: the unit every time of the
   * run is in, and how many of it pass in a real second, instead of the speeds a run has otherwise.
   */
  readonly time?: {
    /** After a number: "years". */
    readonly unit: string;
    /** On the graph: "Time (years)". */
    readonly axis: string;
    readonly rates: readonly { readonly rate: number; readonly label: string }[];
  };
  /** The set-up as it is before it is let go, where something done during a run changed it. */
  readonly again?: (s: S) => S;
  /** A stopwatch to pick up, where timing it by hand is how it is done in a laboratory. */
  readonly stopwatch?: boolean;
  readonly tracks: readonly [Track<S>, ...Track<S>[]];
}

/** The top of a graph's axis, for a set-up. */
export const topOf = <S>(g: Graph<S>, s: S) => (typeof g.yMax === "number" ? g.yMax : g.yMax(s));

/** Seconds (or the run's own unit) across the graph, for a set-up. */
export const spanOf = <S>(run: Run<S>, s: S) =>
  typeof run.span === "number" ? run.span : run.span(s);

export interface TryThis<S> extends Prompt<S> {
  /** What to find; a function where it needs a number from the set-up, such as where to measure. */
  readonly text: string | ((now: S) => string);
  /** What the visitor found, and why, said when they get there. */
  readonly why: (now: S, before: readonly S[]) => string;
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
  /** Say something to a screen reader (and show it by the readings). */
  readonly say: (text: string) => void;
  /** The run's clock, where the simulation has one (Simulation.run). */
  readonly clock: RunClock;
  /** Press an action, as its button does. A run's first button is "release". */
  readonly act: (id: string) => void;
  /** A puzzle's value is still hidden: nothing drawn may say it. */
  readonly hiding: boolean;
}

export interface Simulation<S> {
  readonly id: string;
  readonly name: string;
  /** "on a sonometer". */
  readonly subtitle: string;
  /** Its topic's colour, a token: "var(--pa-topic-waves)". */
  readonly colour: string;
  /** What it asks, in plain words: "Where does the tube boom?". */
  readonly question: string;
  /** The idea behind the answer, in a sentence or two anyone can read. */
  readonly lead: string;
  /** Away from every answer, so there is something to find. */
  readonly initial: S;
  readonly controls: readonly Control<S>[];
  /** With a run, these come after the button that lets go; without one there is at least one. */
  readonly actions: readonly Action<S>[];
  /** For an apparatus that is let go and moves by itself. */
  readonly run?: Run<S>;
  readonly layers: readonly Layer[];
  readonly legend: readonly LegendEntry[];
  /** The one number to watch, large at the top of the panel. */
  readonly watch: (s: S) => { readonly value: string; readonly unit: string };
  /**
   * For one apparatus that comes in more than one kind, each with its own units, controls, graphs and
   * things to find, such as a planet round a star and a satellite round the Earth. The set-up says
   * which it is. They share an id, a name, layers, share links and puzzles.
   */
  readonly forms?: {
    readonly all: readonly Simulation<S>[];
    readonly of: (s: S) => Simulation<S>;
  };
  /** Every reading, for those who want them. */
  readonly readings: (s: S) => readonly Reading[];
  readonly graphs: readonly [Graph<S>, ...Graph<S>[]];
  /** Named set-ups, over the controls. One whose first control is itself the case needs none. */
  readonly cases?: Cases<S>;
  /** After the controls, or right under the first one where that is itself the choice of case. */
  readonly happens?: (s: S) => Happens;
  /** Something to find: one at a time, in this order. */
  readonly prompts: readonly TryThis<S>[];
  /** "Work it out", at least one where a simulation has them (ADR 0071). */
  readonly puzzles?: readonly Puzzle<S>[];
  /** "Where the model breaks": every simulation has one, in its own walk.ts. */
  readonly walk: Walk<S>;
  /** The whole explanation, with its formula. */
  readonly why: string;
  /** A line under the time controls while time is real. */
  readonly timeNote: string;
  /** How fast time runs when it opens: 1, 1/100 or 1/1000. */
  readonly rate: number;
  /**
   * Its own speeds of time in place of the three, such as for ripples, which would flash at the eye if
   * they were drawn as fast as they are.
   */
  readonly rates?: readonly { readonly rate: number; readonly label: string }[];
  /**
   * For what is too fast for any of those, such as light: how much slower it is always drawn, in
   * words. It stands in place of the three speeds; Pause stays.
   */
  readonly slowed?: string;
  /** How to work the apparatus by hand, over the stage; it may depend on what can be moved. */
  readonly hint: string | ((s: S) => string);
  /** The set-up in a few words, over the graph. */
  readonly readout: (s: S) => string;
  /** The share link: the state as text, and back (each value checked). */
  readonly encode: (s: S) => Record<string, string>;
  readonly decode: (query: string, initial: S) => S;
  /** Two states the "Try this" history counts as one. */
  readonly same: (a: S, b: S) => boolean;
  readonly figure: (ctx: FigureContext<S>) => ReactNode;
  /**
   * A second half of the stage: the hidden physics, magnified, beside the apparatus. With nothing to
   * show, such as while its tool is put away, the apparatus has the whole stage.
   */
  readonly inside?: (ctx: FigureContext<S>) => ReactNode;
  /**
   * For an apparatus that is built from parts (ADR 0074): the box they come from, a strip under the
   * stage. What a visitor picks on the bench then has a card of its own, over the controls, and the
   * named set-ups come after them. On a phone the two halves of the stage stand one over the other.
   */
  readonly build?: {
    readonly box: (ctx: FigureContext<S>) => ReactNode;
    readonly picked: (ctx: FigureContext<S>) => ReactNode;
    /** The hint over the stage is a warning now, such as of a short circuit. */
    readonly warns: (s: S) => boolean;
  };
}
