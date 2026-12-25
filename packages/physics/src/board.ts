/**
 * A circuit someone has built by hand, right or wrong: cells, resistors, filament lamps and fuses, each
 * between two named nodes. The network solver (network.ts) does the circuit; here each filament is
 * brought to the temperature its own current gives it (lamp.ts), and a fuse that carries more than its
 * rating melts.
 *
 * Each lamp's resistance is set to what its volts would make it, and the circuit solved again, until
 * nothing moves. That always settles: R goes as V^0.46, so an error shrinks each time. A fuse is taken
 * to melt at once, where a real one takes a time that depends on how far over it is.
 *
 * Volts, amperes, ohms, kelvin. Cross-checked against validation/pa_validation/board.py.
 */
import { lampAt, type Lamp } from "./lamp";
import { solveNetwork, type Element } from "./network";

export type BoardPart =
  | {
      readonly kind: "cell";
      readonly id: string;
      readonly plus: string;
      readonly minus: string;
      readonly emf: number;
      readonly internalResistance: number;
    }
  | {
      readonly kind: "resistor";
      readonly id: string;
      readonly a: string;
      readonly b: string;
      /** More than 0, as every real wire and switch has; Infinity for a gap. */
      readonly ohms: number;
    }
  | {
      readonly kind: "lamp";
      readonly id: string;
      readonly a: string;
      readonly b: string;
      readonly lamp: Lamp;
    }
  | {
      readonly kind: "fuse";
      readonly id: string;
      readonly a: string;
      readonly b: string;
      readonly ohms: number;
      /** It melts above this current, A. */
      readonly rating: number;
      readonly blown: boolean;
    };

export interface BoardSolution {
  /** Through a part from `a` to `b`, A; for a cell, out of its plus. */
  current(id: string): number;
  /** The potential of node `p` above node `q`, V; 0 where nothing joins them. */
  pd(p: string, q: string): number;
  /** A lamp's filament, K. */
  temperature(id: string): number;
}

/** Less than this is the solver's rounding, not a current, A. */
const NOTHING = 1e-12;

export function solveBoard(parts: readonly BoardPart[]): BoardSolution {
  const ohms = new Map<string, number>();
  const heat = new Map<string, number>();
  for (const p of parts) {
    if (p.kind === "lamp") ohms.set(p.id, p.lamp.volts / p.lamp.amps);
    if ((p.kind === "resistor" || p.kind === "fuse") && !(p.ohms > 0))
      throw new RangeError(`${p.id}: a part on the board has some resistance, got ${p.ohms}`);
  }
  const solve = () => {
    const solved = solveNetwork(
      parts.map((p): Element => {
        if (p.kind === "cell") return p;
        const r =
          p.kind === "lamp" ? ohms.get(p.id)! : p.kind === "fuse" && p.blown ? Infinity : p.ohms;
        return { kind: "resistor", id: p.id, a: p.a, b: p.b, ohms: r };
      }),
    );
    if (!solved.ok) throw new RangeError("a cell's plus and minus are one node");
    return solved.solution;
  };
  let s = solve();
  for (let n = 0; n < 200; n += 1) {
    let moved = 0;
    for (const p of parts) {
      if (p.kind !== "lamp") continue;
      const now = lampAt(p.lamp, Math.abs(s.pd(p.a, p.b)));
      moved = Math.max(moved, Math.abs(now.resistance / ohms.get(p.id)! - 1));
      ohms.set(p.id, now.resistance);
      heat.set(p.id, now.temperature);
    }
    if (moved === 0) break;
    s = solve();
    if (moved < 1e-13) break;
  }
  return {
    current(id) {
      const i = s.current(id);
      return Math.abs(i) < NOTHING ? 0 : i;
    },
    pd: (p, q) => s.pd(p, q),
    temperature(id) {
      const t = heat.get(id);
      if (t === undefined) throw new RangeError(`no lamp called ${id}`);
      return t;
    },
  };
}

/** The fuses that melt, the most overloaded first: one that opens may save the next. */
export function fusesThatMelt(
  parts: readonly BoardPart[],
): readonly { readonly id: string; readonly amps: number }[] {
  const melted: { id: string; amps: number }[] = [];
  for (;;) {
    const s = solveBoard(
      parts.map((p) =>
        p.kind === "fuse" && melted.some((m) => m.id === p.id) ? { ...p, blown: true } : p,
      ),
    );
    let worst: { id: string; amps: number; over: number } | undefined;
    for (const p of parts) {
      if (p.kind !== "fuse" || p.blown || melted.some((m) => m.id === p.id)) continue;
      const amps = Math.abs(s.current(p.id));
      const over = amps / p.rating;
      if (over > 1 && over > (worst?.over ?? 1)) worst = { id: p.id, amps, over };
    }
    if (!worst) return melted;
    melted.push({ id: worst.id, amps: worst.amps });
  }
}
