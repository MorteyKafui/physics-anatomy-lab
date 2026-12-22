import type { ComponentType, MouseEvent, ReactNode } from "react";

/**
 * What an experiment gives its Introduction (ADR 0057). The lab's frame draws the four parts the
 * same way for every experiment: the question, one thing to try, the parts on the bench, and the
 * plan. An experiment gives its bench, the numbers it can change, and its words
 * (@pa/i18n/introduction/<id>). Its physics comes from packages/physics like the rest of the lab.
 */
export interface Introduction {
  /** The experiment: its words are under intro.<id>. */
  readonly id: string;
  /** The numbers its words quote, worked out or set in the packages (AGENTS.md rule 1). */
  readonly numbers: Readonly<Record<string, string | number>>;
  readonly parts: readonly IntroPart[];
  /** What the student moves in "try it": each is typed, stepped or slid. */
  readonly controls: readonly IntroControl[];
  /** Something done once, that then plays out on the bench: a pour, a block lowered in. */
  readonly run?: {
    readonly speed: number;
    /** How long it goes on, s of its own time: then the bench is still again. */
    readonly lasts: (values: Values) => number;
  };
  /** The bench moves all the time, so it can be paused. */
  readonly moves?: boolean;
  /** What the bench shows for the numbers set, t s after the run began (undefined before it). */
  readonly read: (values: Values, t: number | undefined) => IntroReading;
  readonly Bench: ComponentType<IntroBenchProps>;
  /** A part's real look, whole or taken apart. */
  readonly Look: ComponentType<{ part: string; apart: boolean; label: string; className: string }>;
  /** How an exam's diagram draws it, where the experiment has one. */
  readonly Diagram?: ComponentType<{ part: string }>;
  /** The words of "Words you will meet": intro.<id>.word.<key>. */
  readonly words: readonly string[];
}

export type Values = Readonly<Record<string, number>>;

export interface IntroPart {
  readonly id: string;
  readonly letter: string;
  readonly name: string;
  readonly what: string;
  readonly handle: string;
  /** The smallest thing it can read, if it is read at all. */
  readonly least?: string;
  readonly symbol: string;
}

export interface IntroControl {
  /** Its label is intro.<id>.try.<control id>. */
  readonly id: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly start: number;
  readonly least: number;
  readonly fine: number;
  readonly coarse: number;
}

export interface IntroReading {
  /** What the instruments show: labelled intro.<id>.try.<reading id>. */
  readonly shown: readonly {
    readonly id: string;
    readonly value: string;
    readonly unit?: string;
  }[];
  /** Which line says what has just happened: intro.<id>.try.note.<note>. */
  readonly note: string;
  /** It is right, or it has finished: the note is drawn as good news. */
  readonly good?: boolean;
  /** Numbers for the note and the bench's description. */
  readonly params?: Readonly<Record<string, string | number>>;
}

export interface IntroBenchProps {
  readonly values: Values;
  /** The bench's clock, s. */
  readonly time: number;
  /** Seconds since the run began, in the experiment's own time; undefined before it. */
  readonly ran: number | undefined;
  /** The part that is lit, with its letter. */
  readonly part: IntroPart | undefined;
  /** Only to be looked at: the bench is still, with no instrument leaned in to. */
  readonly quiet: boolean;
  /** The bench in words, for a screen reader. */
  readonly label: string;
}

/** What the lab's frame draws at the Introduction. */
export interface IntroductionView {
  readonly main: ReactNode;
  readonly guide: ReactNode;
  /** What Read aloud and the spoken coach say here. */
  readonly line: string;
}

/** A step the frame draws itself, the same way for every experiment (this and Your notes). */
export interface FrameStep extends IntroductionView {
  /** Its code is still on the way: the stage has not got its size yet. */
  readonly loading?: boolean;
}

/** The part of the bench a press landed on, if it is one the experiment uses. */
export function partAt(e: MouseEvent, parts: readonly IntroPart[]): string | undefined {
  const id = (e.target as Element).closest?.("[data-part]")?.getAttribute("data-part");
  return parts.some((p) => p.id === id) ? id! : undefined;
}
