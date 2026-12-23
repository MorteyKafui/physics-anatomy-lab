/**
 * The gas's numbers, all from @pa/physics (AGENTS.md rule 1): the set-up the visitor makes, and what
 * it gives. Kept apart from React so it is tested on its own.
 */
import { SYRINGE } from "@pa/apparatus/gas-syringe";
import { averageSpeed, AVOGADRO, gasAmount, gasPressure } from "@pa/physics";

import { snap } from "../_screen/logic";

export interface GasState {
  /** The space the plunger leaves, ml. */
  readonly volume: number;
  /** The water round the barrel, and so the air in it once it has settled, °C. */
  readonly celsius: number;
  /** How much air is shut in, by the space it takes up in the room, ml. */
  readonly air: number;
}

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
export const INITIAL: GasState = { volume: 50, celsius: 20, air: 50 };

/** The air shut in, mol. */
export const amountOf = (s: GasState) =>
  gasAmount(ROOM.pressure, s.air * 1e-6, kelvin(ROOM.celsius));
/** The gauge, kPa from nothing at all (not from the room's pressure). */
export const pressureOf = (s: GasState) =>
  gasPressure(amountOf(s), kelvin(s.celsius), s.volume * 1e-6) / 1e3;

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
    speed: averageSpeed(kelvin(s.celsius)),
    product: pressure * s.volume * 1e-3,
  };
}

/** The tap opened and shut: air goes in or out until the gauge shows the room's pressure. */
export const tapped = (s: GasState): GasState => ({
  ...s,
  air: snap((s.volume * kelvin(ROOM.celsius)) / kelvin(s.celsius), AIR),
});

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
