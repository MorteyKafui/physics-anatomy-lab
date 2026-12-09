/**
 * The sonometer's set-up, outside the client component so server code (a page's readings) can use
 * the same values the live figure does.
 */
import { SONOMETER_LAYOUT as L } from "./art";

/** The set-up the figure was built for: these go into the model with the visitor's choices. */
export const SONOMETER_SETUP = {
  /** g, m s⁻². */
  g: L.g,
  /** Fraction of the load lost to friction in the pulley. */
  pulleyLoss: L.loss,
  /** Quality factor of each of the wire's modes. */
  q: L.q,
  /** How long a fork struck on the rubber pad rings, s (its amplitude falls to 1/e). */
  tau: L.tau,
  /** The vibrating lengths the movable bridge can make, m. */
  reach: L.reach,
  /** How many times larger the wire's motion is drawn with the enlarged layer on. */
  enlarge: L.exag,
  /** How far a pluck pulls the middle of the wire aside, m. */
  pluck: 0.0002,
  /** Drive for a fresh strike: metres of static displacement per mode. */
  drive: 2e-6,
} as const;
