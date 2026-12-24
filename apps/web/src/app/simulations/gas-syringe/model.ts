/**
 * The gas's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and what
 * it gives. Kept apart from React so it is tested on its own.
 */
import { SYRINGE } from "@pa/apparatus/gas-syringe";
import {
  averageSpeed,
  AVOGADRO,
  gasAmount,
  GASES,
  gasPressure,
  gasVolume,
  type GasName,
} from "@pa/physics";

import { snap } from "../_screen/logic";

/** What is kept as it is while something else changes: a gas law each, or nothing in particular. */
export const LAWS = ["boyle", "charles", "pressure", "free"] as const;
export type Law = (typeof LAWS)[number];

export interface GasState {
  /** The space the plunger leaves, ml. */
  readonly volume: number;
  /** The water round the barrel, and so the air in it once it has settled, °C. */
  readonly celsius: number;
  /** How much air is shut in, by the space it takes up in the room, ml. */
  readonly air: number;
  /** Which gas is shut in. */
  readonly gas: GasName;
  readonly law: Law;
  /** Where that law was taken up, which its first p, V and T are read from. */
  readonly from: { readonly volume: number; readonly celsius: number };
  /** Nothing on screen counts from absolute zero: a puzzle asks for it. */
  readonly unsaid?: boolean;
  /** Nothing on screen says which gas it is: a puzzle asks for it. */
  readonly unnamed?: boolean;
}

/** The gases to choose from, lightest first. A puzzle has others. */
export const CHOICES = ["helium", "air", "co2"] as const satisfies readonly GasName[];

export const VOLUME = {
  min: SYRINGE.least,
  max: SYRINGE.most,
  step: 0.5,
  decimals: 1,
  fine: 0.5,
  coarse: 5,
} as const;
export const CELSIUS = { min: 0, max: 90, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;
export const AIR = { min: 10, max: 60, step: 1, decimals: 0, fine: 1, coarse: 10 } as const;

/** The room: one standard atmosphere, and 20 °C. */
export const ROOM = { pressure: 101_325, celsius: 20 } as const;
export const kelvin = (celsius: number) => celsius + 273.15;

/** It opens at the room's own pressure, with everything about changing it still to find. */
export const INITIAL: GasState = {
  volume: 50,
  celsius: 20,
  air: 50,
  gas: "air",
  law: "boyle",
  from: { volume: 50, celsius: 20 },
};

/** The air shut in, mol. */
export const amountOf = (s: GasState) =>
  gasAmount(ROOM.pressure, s.air * 1e-6, kelvin(ROOM.celsius));
/** The gauge, kPa from nothing at all (not from the room's pressure). */
export const pressureOf = (s: GasState) =>
  gasPressure(amountOf(s), kelvin(s.celsius), s.volume * 1e-6) / 1e3;

/** The same gas where its law was taken up. */
export const startOf = (s: GasState): GasState => ({ ...s, ...s.from });
/** Takes up a law, from here. */
export const under = (s: GasState, law: Law): GasState => ({
  ...s,
  law,
  from: { volume: s.volume, celsius: s.celsius },
});
/** The plunger moved by hand: that is Boyle's law, or no law if something else was being kept. */
export const moved = (s: GasState, volume: number): GasState =>
  volume === s.volume ? s : { ...s, volume, law: s.law === "boyle" ? "boyle" : "free" };

/** The coldest and hottest it can be with the plunger free to slide and still in the barrel, °C. */
export function slideRange(s: GasState): readonly [number, number] {
  const each = kelvin(s.from.celsius) / s.from.volume;
  const at = (volume: number) => each * volume - kelvin(0);
  return [
    Math.max(CELSIUS.min, Math.ceil(at(VOLUME.min))),
    Math.min(CELSIUS.max, Math.floor(at(VOLUME.max))),
  ];
}
/** Warmed or cooled. With the pressure kept, the plunger slides to where it is the same again. */
export function heated(s: GasState, celsius: number): GasState {
  if (celsius === s.celsius) return s;
  if (s.law !== "charles")
    return { ...s, celsius, law: s.law === "pressure" ? "pressure" : "free" };
  const [low, high] = slideRange(s);
  const now = Math.min(high, Math.max(low, celsius));
  const held = pressureOf(startOf(s)) * 1e3;
  return { ...s, celsius: now, volume: gasVolume(amountOf(s), kelvin(now), held) * 1e6 };
}
/** Its molecules' mass, g for each mole. */
export const molarOf = (s: GasState) => GASES[s.gas].molarMass * 1e3;
/** Air let in or out: whatever law was being kept starts again with the new amount. */
export const filled = (s: GasState, air: number): GasState =>
  air === s.air ? s : under({ ...s, air }, s.law);

export interface GasReadings {
  readonly pressure: number;
  readonly amount: number;
  readonly molecules: number;
  /** m/s. */
  readonly speed: number;
  /** p V, in joules: the same for one amount at one temperature. */
  readonly product: number;
}
export function readingsOf(s: GasState): GasReadings {
  const amount = amountOf(s);
  const pressure = pressureOf(s);
  return {
    pressure,
    amount,
    molecules: amount * AVOGADRO,
    speed: averageSpeed(kelvin(s.celsius), GASES[s.gas].molarMass),
    product: pressure * s.volume * 1e-3,
  };
}

/** The tap opened and shut: air goes in or out until the gauge shows the room's pressure. */
export const tapped = (s: GasState): GasState =>
  filled(s, snap((s.volume * kelvin(ROOM.celsius)) / kelvin(s.celsius), AIR));

/** Pressure against volume, ml against kPa. */
export const boyleCurve = (s: GasState): [number, number][] =>
  Array.from({ length: 101 }, (_, i) => {
    const volume = 5 + (60 * i) / 100;
    return [volume, pressureOf({ ...s, volume })];
  });
/** Pressure against 1/V: a straight line through nothing, 1/ml against kPa. */
export const inverseCurve = (s: GasState): [number, number][] => [
  [0, 0],
  [0.055, pressureOf({ ...s, volume: 1 / 0.055 })],
];
/** Pressure against temperature, down to where it would be nothing, °C against kPa. */
export const warmCurve = (s: GasState): [number, number][] => [
  [-273.15, 0],
  [100, pressureOf({ ...s, celsius: 100 })],
];
/** Volume against temperature at the pressure it has now, down to where it would be nothing, °C, ml. */
export const spreadCurve = (s: GasState): [number, number][] => [
  [-273.15, 0],
  [100, (s.volume * kelvin(100)) / kelvin(s.celsius)],
];
/** The molecules' average speed against temperature, °C against m/s: from nothing at absolute zero. */
export const speedCurve = (s: GasState): [number, number][] =>
  Array.from({ length: 94 }, (_, i): [number, number] => {
    // Close together at first, where it is steepest.
    const k = (i / 93) ** 2 * kelvin(100);
    return [k - kelvin(0), k ? averageSpeed(k, GASES[s.gas].molarMass) : 0];
  });
