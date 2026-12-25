/**
 * The heating curve of water: ice in a beaker on a heater, stirred, so all of it is at one temperature,
 * until it has melted, boiled and gone.
 *
 * The heater gives P watts. The beaker loses heat to the room in proportion to how much hotter than the
 * room it is, k(θ − θ₀), and gains it while it is colder. So
 *
 *   warming   m c dθ/dt = P − k(θ − θ₀)       an exponential toward θ₀ + P/k
 *   melting, boiling   dm/dt = (P − k(θ − θ₀)) / L     at a steady 0 °C or 100 °C
 *
 * With k = 0 it is the textbook's Q = mcΔθ and Q = mL. Where θ₀ + P/k is not over 100 °C the water never
 * boils. The beaker's own heat, evaporation below 100 °C and what the steam does after it leaves are
 * left out. SI units, temperatures in °C. Cross-checked against validation/pa_validation/heating_curve.py.
 */
export const ICE_HEAT = 2100;
export const WATER_HEAT = 4180;
export const FUSION = 3.34e5;
export const VAPORISATION = 2.257e6;
const BOILS = 100;

export interface Heating {
  /** kg of ice, and its temperature at first, °C, 0 or below. */
  readonly mass: number;
  readonly start: number;
  /** W from the heater, and W lost to the room for each °C hotter than it. */
  readonly power: number;
  readonly loss: number;
  readonly room: number;
}
export type Stage = "ice" | "melting" | "water" | "boiling" | "gone";
export interface HeatingStage {
  readonly stage: Stage;
  /** s from the start; `to` is Infinity where it never ends. */
  readonly from: number;
  readonly to: number;
}
export interface HeatingMoment {
  readonly stage: Stage;
  readonly temperature: number;
  /** kg. */
  readonly ice: number;
  readonly water: number;
  readonly steam: number;
  /** J: what the heater has given, and where it is now. `lost` is less than 0 for heat gained. */
  readonly given: number;
  readonly iceWarmed: number;
  readonly melted: number;
  readonly waterWarmed: number;
  readonly boiled: number;
  readonly lost: number;
}

/** W into the water at a temperature. */
const into = (h: Heating, at: number) => h.power - h.loss * (at - h.room);
/** Seconds to warm from one temperature to another; Infinity where it never gets there. */
function warming(h: Heating, heat: number, from: number, to: number): number {
  if (into(h, from) <= 0 || into(h, to) <= 0) return from >= to ? 0 : Infinity;
  if (h.loss === 0) return (h.mass * heat * (to - from)) / h.power;
  return ((h.mass * heat) / h.loss) * Math.log(into(h, from) / into(h, to));
}
const changing = (h: Heating, latent: number, at: number) =>
  into(h, at) > 0 ? (h.mass * latent) / into(h, at) : Infinity;

/** Each stage it goes through, in order, up to one that never ends. */
export function heatingStages(h: Heating): HeatingStage[] {
  const long: readonly (readonly [Stage, number])[] = [
    ["ice", warming(h, ICE_HEAT, h.start, 0)],
    ["melting", changing(h, FUSION, 0)],
    ["water", warming(h, WATER_HEAT, 0, BOILS)],
    ["boiling", changing(h, VAPORISATION, BOILS)],
    ["gone", Infinity],
  ];
  const out: HeatingStage[] = [];
  let from = 0;
  for (const [stage, seconds] of long) {
    out.push({ stage, from, to: from + seconds });
    from += seconds;
    if (!Number.isFinite(from)) break;
  }
  return out;
}

export function heatingAt(
  h: Heating,
  t: number,
  stages: readonly HeatingStage[] = heatingStages(h),
): HeatingMoment {
  // Once it has gone nothing more happens to it: the heater is switched off.
  const last = stages.at(-1)!;
  const now = last.stage === "gone" ? Math.min(t, last.from) : t;
  const at = stages.find((s) => now < s.to) ?? last;
  const passed = now - at.from;
  const warmed = (heat: number, from: number) =>
    h.loss === 0
      ? from + (h.power * passed) / (h.mass * heat)
      : from + (into(h, from) / h.loss) * -Math.expm1((-h.loss * passed) / (h.mass * heat));
  const order = ["ice", "melting", "water", "boiling", "gone"].indexOf(at.stage);
  const temperature = [warmed(ICE_HEAT, h.start), 0, warmed(WATER_HEAT, 0), BOILS, BOILS][order]!;
  const share = (stage: number, latent: number, place: number) =>
    order < stage
      ? 0
      : order > stage
        ? 1
        : Math.min(1, (into(h, place) * passed) / (h.mass * latent));
  const [melted, boiled] = [share(1, FUSION, 0), share(3, VAPORISATION, BOILS)];
  const given = h.power * now;
  const kept = {
    iceWarmed: h.mass * ICE_HEAT * (Math.min(0, temperature) - h.start),
    melted: h.mass * FUSION * melted,
    waterWarmed: h.mass * WATER_HEAT * Math.max(0, temperature),
    boiled: h.mass * VAPORISATION * boiled,
  };
  return {
    stage: at.stage,
    temperature,
    ice: h.mass * (1 - melted),
    water: h.mass * (melted - boiled),
    steam: h.mass * boiled,
    given,
    ...kept,
    lost: given - kept.iceWarmed - kept.melted - kept.waterWarmed - kept.boiled,
  };
}
