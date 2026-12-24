/**
 * A filament lamp, and lamps joined to a battery in series, in parallel, or in both at once.
 *
 * The filament is a tungsten wire in a vacuum. Its resistance rises with its temperature as T^1.2,
 * which fits the published resistivity of tungsten within 5% from 300 K to 2600 K (the table and its
 * source are in validation/pa_validation/lamp.py). It settles where the electrical power equals what it radiates, by the Stefan–Boltzmann law
 * less what the room sends back:
 *
 *   V² ⁄ R(T) = P₀ (T⁴ − Tᵣ⁴) ⁄ (T₀⁴ − Tᵣ⁴),   R(T) = R₀ (T ⁄ T₀)^1.2
 *
 * with P₀ and R₀ from the lamp's label (its rated volts and amperes) at its rated temperature T₀. So
 * V ⁄ I is not constant: well above room temperature I goes as V^0.54. Heat lost along the supports
 * is left out, and the emissivity is taken as constant.
 *
 * Volts, amperes, ohms, kelvin. Cross-checked against validation/pa_validation/lamp.py.
 */
import { solveNetwork, type Element } from "./network";

export interface Lamp {
  /** On its label. */
  readonly volts: number;
  readonly amps: number;
  /** The filament's temperature at its rated volts, K. */
  readonly temperature: number;
}

/** The room, K. */
export const ROOM = 293;
/** How tungsten's resistivity rises with temperature. */
const RISE = 1.2;

export interface Filament {
  readonly current: number;
  readonly resistance: number;
  readonly temperature: number;
}

/** The filament's resistance at a temperature. */
export const filamentResistance = (lamp: Lamp, temperature: number) =>
  (lamp.volts / lamp.amps) * (temperature / lamp.temperature) ** RISE;

/** The lamp once it has settled, with a steady potential difference across it. */
export function lampAt(lamp: Lamp, volts: number, room = ROOM): Filament {
  if (!(volts >= 0) || !Number.isFinite(volts))
    throw new RangeError(`volts must be a number ≥ 0, got ${volts}`);
  const rated = lamp.volts * lamp.amps;
  const span = lamp.temperature ** 4 - room ** 4;
  const surplus = (T: number) =>
    volts ** 2 / filamentResistance(lamp, T) - (rated * (T ** 4 - room ** 4)) / span;
  // Hotter, it takes in less and gives out more: one temperature balances them.
  let [lo, hi] = [room, lamp.temperature];
  while (surplus(hi) > 0) hi *= 1.5;
  for (let i = 0; i < 200 && hi - lo > 1e-13 * hi; i += 1) {
    const mid = (lo + hi) / 2;
    if (surplus(mid) > 0) lo = mid;
    else hi = mid;
  }
  const temperature = volts === 0 ? room : (lo + hi) / 2;
  const resistance = filamentResistance(lamp, temperature);
  return { current: volts / resistance, resistance, temperature };
}

/** Planck's second constant, hc ⁄ k, µm K. */
const C2 = 14387.77;

/**
 * Light the eye sees from a filament at T, as a share of what it gives at T₀: Planck's law over the
 * visible, weighted by the eye's daylight response (a Gaussian about 0.559 µm).
 */
export function visibleLight(temperature: number, rated: number): number {
  const sum = (T: number) => {
    let total = 0;
    for (let i = 0; i <= 200; i += 1) {
      const um = 0.38 + (0.4 * i) / 200;
      const eye = Math.exp(-285.4 * (um - 0.559) ** 2);
      total += (eye * (i === 0 || i === 200 ? 0.5 : 1)) / (um ** 5 * Math.expm1(C2 / (um * T)));
    }
    return total;
  };
  return sum(temperature) / sum(rated);
}

/**
 * How the lamps are joined, from the battery's plus: all in one loop; each on a path of its own; the
 * first, `then` the second and third side by side; or the first and second in a row, `beside` the
 * third. The last two are of three lamps.
 */
export type LampJoin = "series" | "parallel" | "then" | "beside";

/** Each lamp's two ends in a circuit of `n`, the one nearer the plus first. */
function endsIn(join: LampJoin, n: number, i: number): readonly [string, string] {
  if (join === "parallel") return ["in", "minus"];
  if (join === "then") return i === 0 ? ["in", "n1"] : ["n1", "minus"];
  if (join === "beside" && i === 2) return ["in", "minus"];
  const last = join === "beside" ? 1 : n - 1;
  return [i === 0 ? "in" : `n${i}`, i === last ? "minus" : `n${i + 1}`];
}

export interface LampCircuit {
  readonly lamp: Lamp;
  readonly cells: number;
  /** Each cell's emf and internal resistance; the cells are in series. */
  readonly emf: number;
  readonly internalResistance: number;
  readonly lamps: number;
  readonly join: LampJoin;
  /** The switch next to the battery is open, so nothing flows. */
  readonly open?: boolean;
  /** Which lamps are out of their holders, or broken: no current passes them. */
  readonly out?: readonly number[];
}

export interface LampReadings {
  /** The current the battery gives. */
  readonly main: number;
  /** The potential difference across the battery's ends. */
  readonly battery: number;
  /** Across each holder, and through it. */
  readonly each: readonly (Filament & { readonly volts: number })[];
}

/** Every current and potential difference, with each filament as hot as its own current makes it. */
export function lampReadings(c: LampCircuit): LampReadings {
  if (!Number.isInteger(c.lamps) || c.lamps < 1)
    throw new RangeError(`a circuit has a whole number of lamps from 1, got ${c.lamps}`);
  if ((c.join === "then" || c.join === "beside") && c.lamps !== 3)
    throw new RangeError(`that way of joining is of three lamps, got ${c.lamps}`);
  const gone = (i: number) => c.out?.includes(i) ?? false;
  // Closed, the switch is part of the wire; open, it is a gap as an empty holder is.
  const node = (name: string) => (name === "in" && !c.open ? "plus" : name);
  const ends = (i: number) => endsIn(c.join, c.lamps, i).map(node) as [string, string];
  const ohms = Array.from({ length: c.lamps }, () => c.lamp.volts / c.lamp.amps);
  // Voltmeters are taken as perfect; a very large one across each holder ties loose ends down, so
  // the gap a lamp leaves in a series circuit shows the whole of the battery's volts.
  const solve = () => {
    const elements: Element[] = [
      {
        kind: "cell",
        id: "battery",
        minus: "minus",
        plus: "plus",
        emf: c.cells * c.emf,
        internalResistance: c.cells * c.internalResistance,
      },
      ...(c.open
        ? [{ kind: "resistor", id: "switch", a: "plus", b: "in", ohms: 1e12 } as const]
        : []),
      ...ohms.map((r, i): Element => {
        const [a, b] = ends(i);
        return { kind: "resistor", id: `lamp${i}`, a, b, ohms: gone(i) ? 1e12 : r };
      }),
    ];
    const solved = solveNetwork(elements);
    if (!solved.ok) throw new Error("lamps cannot short a battery");
    return solved.solution;
  };
  let s = solve();
  for (let n = 0; n < 200; n += 1) {
    let moved = 0;
    for (let i = 0; i < c.lamps; i += 1) {
      if (gone(i)) continue;
      const next = lampAt(c.lamp, Math.abs(s.pd(...ends(i)))).resistance;
      moved = Math.max(moved, Math.abs(next / ohms[i]! - 1));
      ohms[i] = next;
    }
    s = solve();
    if (moved < 1e-13) break;
  }
  const each = ohms.map((_, i) => {
    const volts = s.pd(...ends(i));
    if (gone(i)) return { volts, current: 0, resistance: Infinity, temperature: ROOM };
    // With a gap in the loop the lamps left have nothing across them.
    const v = Math.abs(volts) < 1e-6 ? 0 : volts;
    return { volts: v, ...lampAt(c.lamp, v) };
  });
  // The battery gives what every lamp joined to its plus takes.
  const main = each.reduce(
    (sum, e, i) => (endsIn(c.join, c.lamps, i)[0] === "in" ? sum + e.current : sum),
    0,
  );
  return { main, battery: s.pd("plus", "minus"), each };
}
