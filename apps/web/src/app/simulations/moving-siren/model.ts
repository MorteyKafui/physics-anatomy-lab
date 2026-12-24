/**
 * The siren's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and
 * what it does. Kept apart from React so it is tested on its own.
 */
import { SIREN_SETUP } from "@pa/apparatus/moving-siren";
import { crestsApart, heardAt, pitchAhead, speedOfSound } from "@pa/physics";

export interface SirenState {
  /** Its own pitch, Hz, and its speed, m/s. */
  readonly pitch: number;
  readonly speed: number;
  /** How far the microphone is from the track, m. */
  readonly aside: number;
}

export const PITCH = { min: 400, max: 1000, step: 10, decimals: 0, fine: 10, coarse: 100 } as const;
export const SPEED = { min: 0, max: 300, step: 1, decimals: 0, fine: 1, coarse: 20 } as const;
export const ASIDE = { min: 5, max: 45, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;

/** The speed of sound in air at 20 °C, m/s. */
export const SOUND = speedOfSound(20)!;

/** It opens as a fast ambulance on an open road: about 110 km/h. */
export const INITIAL: SirenState = { pitch: 700, speed: 30, aside: 10 };

export const heard = (s: SirenState, seconds: number) =>
  heardAt(
    { pitch: s.pitch, speed: s.speed, start: SIREN_SETUP.from },
    { along: 0, aside: s.aside },
    SOUND,
    seconds,
  );
/** When it reaches the end of the track, s: never, standing still. */
export const endOf = (s: SirenState) =>
  s.speed > 0 ? (SIREN_SETUP.to - SIREN_SETUP.from) / s.speed : Infinity;
/** Seconds across the graph: the whole run, or a window of it when it is slow. */
export const spanOf = (s: SirenState) => Math.min(endOf(s), 20);
/** What the microphone hears, Hz: nothing once the run is over. */
export const lineOf = (s: SirenState, seconds: number) =>
  seconds > endOf(s) * (1 + 1e-9) ? Number.NaN : heard(s, seconds).pitch;

export interface SirenReadings {
  /** Straight ahead of it and straight behind it: pitch, Hz, and from wave to wave, m. */
  readonly ahead: number;
  readonly behind: number;
  readonly drop: number;
  readonly shorter: number;
  readonly longer: number;
  /** Its speed as a share of sound's. */
  readonly share: number;
}
export function readingsOf(s: SirenState): SirenReadings {
  const ahead = pitchAhead(s.pitch, s.speed, SOUND);
  const behind = pitchAhead(s.pitch, -s.speed, SOUND);
  return {
    ahead,
    behind,
    drop: ahead - behind,
    shorter: crestsApart(s.pitch, s.speed, SOUND),
    longer: crestsApart(s.pitch, -s.speed, SOUND),
    share: s.speed / SOUND,
  };
}

/** The wave in front of it against its speed, m/s against cm. */
export const waveLine = (s: SirenState): [number, number][] => [
  [0, crestsApart(s.pitch, 0, SOUND) * 100],
  [340, crestsApart(s.pitch, 340, SOUND) * 100],
];
/** How many times its own pitch is heard in front of it, against its speed. */
export const riseCurve = (): [number, number][] =>
  Array.from({ length: 101 }, (_, i) => [i * 3, pitchAhead(1, i * 3, SOUND)]);

/** How loud it is drawn and played, 0 to 1: sound that spreads out falls off with distance. */
export const loudness = (s: SirenState, seconds: number) =>
  Math.min(1, 10 / heard(s, seconds).distance);
