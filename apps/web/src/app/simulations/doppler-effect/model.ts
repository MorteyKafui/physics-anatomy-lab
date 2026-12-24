/**
 * The Doppler effect's numbers, all from @pa/physics (AGENTS.md rule 1): the case and the set-up the
 * visitor chooses, where the siren and the microphone go, and what is heard. Kept apart from React so
 * it is tested on its own.
 */
import { DOPPLER_SETUP, type Rider } from "@pa/apparatus/doppler-effect";
import {
  boomAt,
  coneAngle,
  crestsApart,
  dopplerPitch,
  heardAt,
  heardBehindCone,
  pitchesLeftBehind,
  speedOfSound,
} from "@pa/physics";

/**
 * Who moves, and which way: the siren is the source and the microphone the observer. In "past" the
 * microphone stands beside the track; in every other case both are on it, one line apart.
 */
export const CASES = [
  "siren-to",
  "siren-from",
  "mic-to",
  "mic-from",
  "both-to",
  "both-from",
  "past",
  "chase",
] as const;
/** Faster than sound is a case of its own, with its own controls and graphs (faster.ts). */
export type Case = (typeof CASES)[number] | "faster";
export const EVERY_CASE: readonly Case[] = [...CASES, "faster"];

export interface DopplerState {
  readonly which: Case;
  /** The siren's own pitch, Hz. */
  readonly pitch: number;
  /** The siren's speed and the microphone's, m/s, for the cases in which each moves. */
  readonly siren: number;
  readonly mic: number;
  /** The siren's speed when it is faster than sound, m/s. */
  readonly faster: number;
  /** How far the microphone is from the track, m, when the siren goes past it. */
  readonly aside: number;
  /** Set while its speed is to be found from the pitches: nothing on the stage says or sets it. */
  readonly trap?: boolean;
}

export const PITCH = { min: 400, max: 1000, step: 10, decimals: 0, fine: 10, coarse: 100 } as const;
export const SPEED = { min: 0, max: 300, step: 1, decimals: 0, fine: 1, coarse: 20 } as const;
/**
 * From 1.2 to 2 times the speed of sound. Nearer to it, the waves pile up so slowly that hundreds
 * of them would lie on the track at once.
 */
export const FASTER = { min: 420, max: 700, step: 5, decimals: 0, fine: 5, coarse: 50 } as const;
export const ASIDE = { min: 5, max: 45, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;

/** The speed of sound in air at 20 °C, m/s. */
export const SOUND = speedOfSound(20)!;

/** It opens as a fast ambulance on an open road, about 110 km/h, going past. */
export const INITIAL: DopplerState = {
  which: "past",
  pitch: 700,
  siren: 30,
  mic: 30,
  faster: 480,
  aside: 10,
};

/**
 * For each case: where the siren and the microphone start, m, the way each goes on the page (right,
 * left, or nowhere), and whether that is toward the other (1), away from it (−1), or neither.
 */
interface Layout {
  readonly siren: { readonly from: number; readonly way: number; readonly toward: number };
  readonly mic: { readonly from: number; readonly way: number; readonly toward: number };
}
const LAYOUT: Readonly<Record<Case, Layout>> = {
  past: { siren: { from: -80, way: 1, toward: 1 }, mic: { from: 0, way: 0, toward: 0 } },
  faster: { siren: { from: -80, way: 1, toward: 1 }, mic: { from: 0, way: 0, toward: 0 } },
  "siren-to": { siren: { from: -80, way: 1, toward: 1 }, mic: { from: 60, way: 0, toward: 0 } },
  "siren-from": { siren: { from: -46, way: 1, toward: -1 }, mic: { from: -70, way: 0, toward: 0 } },
  "mic-to": { siren: { from: -60, way: 0, toward: 0 }, mic: { from: 80, way: -1, toward: 1 } },
  "mic-from": { siren: { from: -70, way: 0, toward: 0 }, mic: { from: -46, way: 1, toward: -1 } },
  "both-to": { siren: { from: -80, way: 1, toward: 1 }, mic: { from: 80, way: -1, toward: 1 } },
  "both-from": { siren: { from: -12, way: -1, toward: -1 }, mic: { from: 12, way: 1, toward: -1 } },
  chase: { siren: { from: -80, way: 1, toward: 1 }, mic: { from: -20, way: 1, toward: -1 } },
};
export const layoutOf = (s: DopplerState) => LAYOUT[s.which];
export const sirenMoves = (s: DopplerState) => layoutOf(s).siren.way !== 0;
/** The microphone stands beside the track and the siren goes past it. */
export const goesPast = (s: DopplerState) => s.which === "past" || s.which === "faster";
export const micMoves = (s: DopplerState) => layoutOf(s).mic.way !== 0;

/** Where the two go, their speeds to the right, m/s, and how far apart their lines are, m. */
export function ridersOf(s: DopplerState): { siren: Rider; mic: Rider; aside: number } {
  const { siren, mic } = layoutOf(s);
  return {
    siren: {
      from: siren.from,
      speed: siren.way * (s.which === "faster" ? s.faster : s.siren) || 0,
    },
    mic: { from: mic.from, speed: mic.way * s.mic || 0 },
    aside: goesPast(s) ? s.aside : 0,
  };
}
/** The way the siren's horn points: the way it goes, or to the microphone. */
export const facesOf = (s: DopplerState): 1 | -1 => (layoutOf(s).siren.way < 0 ? -1 : 1);

/** What the microphone hears of a siren slower than sound. */
export function heard(s: DopplerState, seconds: number) {
  const { siren, mic, aside } = ridersOf(s);
  return heardAt(
    { pitch: s.pitch, speed: siren.speed, start: siren.from },
    { along: mic.from, aside, speed: mic.speed },
    SOUND,
    seconds,
  );
}

/** When the run is over, s: one is at the end of the track, or they are close. Never, if neither moves. */
export function endOf(s: DopplerState): number {
  const { siren, mic } = ridersOf(s);
  const { near, end } = DOPPLER_SETUP;
  let first = Infinity;
  for (const { from, speed } of [siren, mic])
    if (speed) first = Math.min(first, (Math.sign(speed) * end - from) / speed);
  if (!goesPast(s)) {
    const closing = (siren.speed - mic.speed) * Math.sign(mic.from - siren.from);
    if (closing > 0) first = Math.min(first, (Math.abs(mic.from - siren.from) - near) / closing);
  }
  return first;
}
/** Seconds across the graph: the whole run, or a window of it when it is slow. */
export const spanOf = (s: DopplerState) => Math.min(endOf(s), 20);
/** What the microphone hears, Hz: nothing once the run is over. */
export const lineOf = (s: DopplerState, seconds: number) =>
  seconds > endOf(s) * (1 + 1e-9) ? Number.NaN : heard(s, seconds).pitch;

/** How fast each goes toward the other, m/s: away counts as less than nothing. */
export const towardOf = (s: DopplerState) => ({
  siren: layoutOf(s).siren.toward * s.siren || 0,
  mic: layoutOf(s).mic.toward * s.mic || 0,
});

export interface DopplerReadings {
  /** The pitch heard on one line, coming for "past", and the pitch once it has gone past, Hz. */
  readonly heard: number;
  readonly gone: number;
  /** From wave to wave: from a siren that stands still, and as they reach the microphone, m. */
  readonly own: number;
  readonly wave: number;
  readonly waveGone: number;
  /** How fast the waves and the microphone meet, m/s. */
  readonly meet: number;
}
export function readingsOf(s: DopplerState): DopplerReadings {
  const { siren, mic } = towardOf(s);
  return {
    heard: dopplerPitch(s.pitch, siren, mic, SOUND),
    gone: dopplerPitch(s.pitch, -siren, -mic, SOUND),
    own: crestsApart(s.pitch, 0, SOUND),
    wave: crestsApart(s.pitch, siren, SOUND),
    waveGone: crestsApart(s.pitch, -siren, SOUND),
    meet: SOUND + mic,
  };
}
/** From wave to wave on the right of the siren and on its left, m, for the rings drawn. */
export function sidesOf(s: DopplerState): readonly [number | undefined, number] {
  const { speed } = ridersOf(s).siren;
  // Faster than sound, no wave is ever ahead of it.
  return [
    speed < SOUND ? crestsApart(s.pitch, speed, SOUND) : undefined,
    crestsApart(s.pitch, -speed, SOUND),
  ];
}

/** The wave that reaches the microphone against the siren's speed, m/s against cm. */
export const waveLine = (s: DopplerState): [number, number][] => {
  const { toward } = layoutOf(s).siren;
  return [0, 340].map((v) => [v, crestsApart(s.pitch, toward * v, SOUND) * 100]);
};
export const wavePoint = (s: DopplerState): [number, number] => [
  sirenMoves(s) ? s.siren : 0,
  readingsOf(s).wave * 100,
];
/**
 * The pitch heard, over the siren's own, against speed: the siren's, or the microphone's if only it
 * moves. The other one's stays as it is.
 */
export const riseCurve = (s: DopplerState): [number, number][] =>
  Array.from({ length: 101 }, (_, i) => {
    const v = i * 3;
    return [v, readingsOf(sirenMoves(s) ? { ...s, siren: v } : { ...s, mic: v }).heard / s.pitch];
  });
export const risePoint = (s: DopplerState): [number, number] => [
  sirenMoves(s) ? s.siren : s.mic,
  readingsOf(s).heard / s.pitch,
];

/** How loud it is played, 0 to 1: sound that spreads out falls off with distance. */
export const loudness = (s: DopplerState, seconds: number) =>
  Math.min(1, 15 / heard(s, seconds).distance);

/** A siren faster than sound, and the microphone it goes past, as @pa/physics wants them. */
const passing = (s: DopplerState) =>
  [
    { pitch: s.pitch, speed: s.faster, start: LAYOUT.faster.siren.from },
    { along: LAYOUT.faster.mic.from, aside: s.aside },
  ] as const;
/** When the cone reaches the microphone, and how far past the siren is by then. */
export const boomOf = (s: DopplerState) => boomAt(...passing(s), SOUND);
/** What is heard after the boom: the sound sent since, and the sound sent before it, backwards. */
export const bothHeard = (s: DopplerState, seconds: number) =>
  heardBehindCone(...passing(s), SOUND, seconds);

export interface ConeReadings {
  /** How many times the speed of sound it goes. */
  readonly times: number;
  /** From the cone's edge to the track, radians and degrees. */
  readonly angle: number;
  readonly degrees: number;
  /** How far past the microphone the siren is at the boom, m, and how long after it went by, s. */
  readonly past: number;
  readonly late: number;
  /** The two pitches once it is far away, Hz. */
  readonly forwards: number;
  readonly backwards: number;
}
export function coneOf(s: DopplerState): ConeReadings {
  const angle = coneAngle(s.faster, SOUND);
  const { past } = boomOf(s);
  const [forwards, backwards] = pitchesLeftBehind(s.pitch, s.faster, SOUND);
  return {
    times: s.faster / SOUND,
    angle,
    degrees: (angle * 180) / Math.PI,
    past,
    late: past / s.faster,
    forwards,
    backwards,
  };
}
