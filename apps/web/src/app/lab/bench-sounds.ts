import type { LabSound } from "@pa/audio";
import type {
  BenchCommand,
  LensBenchCommand,
  MixturesCommand,
  PendulumPart,
  PinsBenchCommand,
  SolidCommand,
} from "@pa/experiments";

/**
 * What the bench sounds like (ADR 0063): one sound for everything a student can do on it, by
 * experiment. Each table names every command its bench knows, so a new command, or a new
 * experiment, does not build until someone has decided how it sounds; `null` is something that
 * makes no sound. Nothing is heard unless the student has turned sound on (use-audio.ts).
 */
type SoundsOf<C extends { type: string }> = Record<C["type"], LabSound | null>;

export const BENCH_SOUNDS = {
  "ohms-law": {
    connect: "screw",
    disconnect: "screw",
    "close-key": "plug",
    "open-key": "plug",
    "press-jockey": "jockey",
    "slide-jockey": "scrape",
    "lift-jockey": "tick",
  } satisfies SoundsOf<BenchCommand>,
  "converging-lens": {
    move: "slide",
    "set-height": "tick",
  } satisfies SoundsOf<LensBenchCommand>,
  "converging-lens-pins": {
    move: "slide",
    "set-tip": "cork",
    // The student moves their own eye, not the apparatus.
    "set-eye": null,
  } satisfies SoundsOf<PinsBenchCommand>,
  "method-of-mixtures": {
    fill: "fill",
    cover: "lid",
    stir: "stir",
    pour: "pour",
    empty: "empty",
  } satisfies SoundsOf<MixturesCommand>,
  "method-of-mixtures-solid": {
    fill: "fill",
    weigh: "balance",
    cover: "lid",
    stir: "stir",
    transfer: "splash",
    empty: "empty",
  } satisfies SoundsOf<SolidCommand>,
} as const;

/** The pendulum is put together part by part: each sounds of what it is made of. */
export const PART_SOUNDS: Record<PendulumPart, LabSound> = {
  base: "iron",
  rod: "metal",
  clamp: "screw",
  cork: "cork",
  thread: "thread",
  bob: "metal",
  watch: "plastic",
};

type Benches = typeof BENCH_SOUNDS;

/** The sound of a command on a bench, or nothing. */
export function benchSound<E extends keyof Benches>(
  experiment: E,
  command: { type: keyof Benches[E] },
): LabSound | undefined {
  return (BENCH_SOUNDS[experiment][command.type] as LabSound | null) ?? undefined;
}
