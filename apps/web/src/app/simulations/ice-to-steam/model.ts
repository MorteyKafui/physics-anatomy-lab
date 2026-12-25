/**
 * Ice to steam's numbers, all from @pa/physics (AGENTS.md rule 1): how the temperature climbs, stops
 * and climbs again, and where the heat has gone. Kept apart from React so it is tested on its own. The
 * screen works in grams, minutes and kilojoules.
 */
import {
  FUSION,
  heatingAt,
  heatingStages,
  ICE_HEAT,
  VAPORISATION,
  WATER_HEAT,
  type Heating,
  type HeatingStage,
  type Stage,
} from "@pa/physics";

export type { Stage };
export interface IceState {
  /** g of ice. */
  readonly mass: number;
  /** °C at first. */
  readonly start: number;
  /** W. */
  readonly power: number;
  /** The beaker is wrapped up, with a lid on. */
  readonly lagged: boolean;
}
const spec = (min: number, max: number, step: number, coarse: number) =>
  ({ min, max, step, decimals: 0, fine: step, coarse }) as const;
export const POWER = spec(20, 500, 10, 50);
export const MASS = spec(50, 300, 25, 50);
export const START = spec(-30, 0, 1, 5);
export const INITIAL: IceState = { mass: 200, start: -20, power: 300, lagged: false };

/** °C. */
export const ROOM = 20;
/** W lost to the room for each °C hotter than it, from an open beaker and from one wrapped up. */
export const LOSS = { bare: 0.55, lagged: 0.11 } as const;
export const lossOf = (s: Pick<IceState, "lagged">) => (s.lagged ? LOSS.lagged : LOSS.bare);
const heatingOf = (s: IceState, loss: number = lossOf(s)): Heating => ({
  mass: s.mass / 1000,
  start: s.start,
  power: s.power,
  loss,
  room: ROOM,
});

interface Plan {
  readonly real: { readonly h: Heating; readonly stages: readonly HeatingStage[] };
  readonly book: { readonly h: Heating; readonly stages: readonly HeatingStage[] };
}
const plans = new Map<string, Plan>();
function planOf(s: IceState): Plan {
  const key = `${s.mass} ${s.start} ${s.power} ${s.lagged}`;
  let plan = plans.get(key);
  if (!plan) {
    const [h, b] = [heatingOf(s), heatingOf(s, 0)];
    plan = {
      real: { h, stages: heatingStages(h) },
      book: { h: b, stages: heatingStages(b) },
    };
    if (plans.size > 300) plans.clear();
    plans.set(key, plan);
  }
  return plan;
}
/** So many minutes after the heater is switched on. */
export function momentOf(s: IceState, minutes: number) {
  const { h, stages } = planOf(s).real;
  return heatingAt(h, minutes * 60, stages);
}
/** The same by Q = mcΔθ and Q = mL, with nothing lost to the room. */
export function bookOf(s: IceState, minutes: number) {
  const { h, stages } = planOf(s).book;
  return heatingAt(h, minutes * 60, stages);
}
/** When a stage begins, minutes; Infinity where it never does. */
export const beginsAt = (s: IceState, stage: Stage) => {
  const at = planOf(s).real.stages.find((x) => x.stage === stage);
  return at ? at.from / 60 : Infinity;
};
export const boils = (s: IceState) => Number.isFinite(beginsAt(s, "boiling"));
/** The hottest the water can get, °C: where the room takes all that the heater gives. */
export const hottest = (s: IceState) => Math.min(100, ROOM + s.power / lossOf(s));
/** The run's end, minutes: all of it gone, or as hot as it will ever be. */
export function endOf(s: IceState): number {
  if (boils(s)) return beginsAt(s, "gone");
  const settling = ((s.mass / 1000) * WATER_HEAT) / lossOf(s) / 60;
  return beginsAt(s, "water") + 7 * settling;
}
/** Each step's heat with nothing lost, kJ. */
export const needs = (s: IceState) => {
  const m = s.mass / 1000;
  const kJ = {
    ice: (m * ICE_HEAT * -s.start) / 1e3,
    melting: (m * FUSION) / 1e3,
    water: (m * WATER_HEAT * 100) / 1e3,
    boiling: (m * VAPORISATION) / 1e3,
  };
  return { ...kJ, all: kJ.ice + kJ.melting + kJ.water + kJ.boiling };
};
/** Minutes to come to the boil with nothing lost. */
export const bookBoils = (s: IceState) => {
  const n = needs(s);
  return ((n.ice + n.melting + n.water) * 1e3) / s.power / 60;
};
/** kJ/kg and kJ/(kg °C), as the formulas show them. */
export const CONSTANTS = {
  ice: ICE_HEAT / 1e3,
  water: WATER_HEAT / 1e3,
  fusion: FUSION / 1e3,
  vaporisation: VAPORISATION / 1e3,
};

// ---------- the dial ----------
export const dialOf = (power: number) => (power - POWER.min) / (POWER.max - POWER.min);
export const powerOf = (dial: number) => POWER.min + dial * (POWER.max - POWER.min);

// ---------- numbers as they are read ----------
const sign = (text: string) => text.replace("-", "−");
export const degrees = (v: number) => `${sign((Math.abs(v) < 0.05 ? 0 : v).toFixed(1))} °C`;
export const kilojoules = (v: number) => `${sign((Math.abs(v) < 0.05 ? 0 : v).toFixed(1))} kJ`;
export const minutes = (v: number) => `${v.toFixed(v < 100 ? 1 : 0)} min`;
