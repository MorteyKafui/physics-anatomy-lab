/**
 * The molecules in the syringe, as dots: each keeps a place along and across the gas, from 0 to 1,
 * and a velocity drawn from Maxwell's distribution, in units of √(R T ⁄ M), so warming the gas speeds
 * every one up together. They pass through one another: an ideal gas's molecules take up no room.
 */

export interface Molecule {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/** Where one has just met the plunger, and how long ago, s. */
export interface Hit {
  readonly y: number;
  age: number;
}

/** The same dots every time: a small seeded generator (mulberry32). */
export function crowd(count: number, seed = 7): Molecule[] {
  let s = seed;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // One part of a velocity is normally shared out (Box and Muller).
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return Array.from({ length: count }, () => ({
    x: next(),
    y: next(),
    vx: normal(),
    vy: normal(),
  }));
}

/**
 * Moves them on: `along` and `across` are how much of the gas's length and height a molecule of unit
 * velocity crosses in this step. Those that meet the plunger, at 1, are added to `hits`.
 */
export function step(crowd: readonly Molecule[], along: number, across: number, hits?: Hit[]) {
  for (const m of crowd) {
    m.x += m.vx * along;
    m.y += m.vy * across;
    // As many turns as it takes, for a quick one in a small space.
    while (m.x < 0 || m.x > 1) {
      if (m.x > 1) hits?.push({ y: Math.min(1, Math.max(0, m.y)), age: 0 });
      m.x = m.x < 0 ? -m.x : 2 - m.x;
      m.vx = -m.vx;
    }
    while (m.y < 0 || m.y > 1) {
      m.y = m.y < 0 ? -m.y : 2 - m.y;
      m.vy = -m.vy;
    }
  }
}
