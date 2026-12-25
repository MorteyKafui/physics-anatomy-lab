/**
 * A resistor, a coil and a capacitor in series on an alternating supply, once it has settled.
 *
 * The supply is V sin ωt. The coil has an inductance L and, being wire, a resistance r of its own. The
 * current is I sin(ωt − φ) with I = V ÷ Z, Z² = (R + r)² + (ωL − 1/ωC)² and tan φ = (ωL − 1/ωC) ÷ (R + r):
 * φ is more than 0 when the current comes after the supply's p.d. It is most at ω = 1/√(LC).
 *
 * What a circuit does in its first few cycles, before it settles, is left out. Volts, hertz, ohms,
 * henries, farads, amperes. A p.d. given at its peak gives peaks; given as r.m.s., r.m.s. values.
 * Cross-checked against validation/pa_validation/ac_circuit.py.
 */
export interface AcCircuit {
  readonly volts: number;
  readonly hertz: number;
  readonly ohms: number;
  /** Left out where there is no coil. */
  readonly coil?: { readonly henries: number; readonly ohms: number } | undefined;
  /** Left out where there is no capacitor. */
  readonly farads?: number | undefined;
}
export interface AcAnswer {
  /** ωL and 1/ωC, Ω. */
  readonly coilReactance: number;
  readonly capacitorReactance: number;
  readonly impedance: number;
  readonly current: number;
  /** By how much of a turn the current comes after the supply's p.d., radians. */
  readonly phase: number;
  /** P.d. across each part. The coil's takes in its own resistance. */
  readonly resistorVolts: number;
  readonly coilVolts: number;
  readonly capacitorVolts: number;
}

export function acCircuit(c: AcCircuit): AcAnswer {
  const w = 2 * Math.PI * c.hertz;
  const coilReactance = c.coil ? w * c.coil.henries : 0;
  const capacitorReactance = c.farads === undefined ? 0 : 1 / (w * c.farads);
  const own = c.coil?.ohms ?? 0;
  const across = coilReactance - capacitorReactance;
  const impedance = Math.hypot(c.ohms + own, across);
  const current = c.volts / impedance;
  return {
    coilReactance,
    capacitorReactance,
    impedance,
    current,
    phase: Math.atan2(across, c.ohms + own),
    resistorVolts: current * c.ohms,
    coilVolts: current * Math.hypot(own, coilReactance),
    capacitorVolts: current * capacitorReactance,
  };
}

/** The same circuit at a moment, with its supply at V sin ωt. */
export interface AcMoment {
  readonly supply: number;
  readonly current: number;
  readonly resistor: number;
  readonly coil: number;
  readonly capacitor: number;
}
export function acMoment(c: AcCircuit, t: number, answer = acCircuit(c)): AcMoment {
  const turn = 2 * Math.PI * c.hertz * t;
  const current = answer.current * Math.sin(turn - answer.phase);
  const ahead = answer.current * Math.cos(turn - answer.phase);
  return {
    supply: c.volts * Math.sin(turn),
    current,
    resistor: current * c.ohms,
    coil: current * (c.coil?.ohms ?? 0) + ahead * answer.coilReactance,
    capacitor: -ahead * answer.capacitorReactance,
  };
}

/** Where the coil and the capacitor cancel, 1 ÷ (2π√(LC)), Hz. */
export const resonantFrequency = (henries: number, farads: number): number =>
  1 / (2 * Math.PI * Math.sqrt(henries * farads));
