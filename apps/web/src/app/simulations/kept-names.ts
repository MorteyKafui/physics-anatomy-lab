/**
 * How a kept simulation is named on the device (ADR 0066), shared by the service worker, which
 * keeps it, and the pages, which say so.
 */
const PREFIX = "simulation:";

/** One cache for each simulation and version of the site. */
export const cacheName = (id: string, build: string) => `${PREFIX}${id}:${build}`;

/** The simulation a cache holds, or null for a cache of something else. */
export function simulationIn(name: string): string | null {
  return name.startsWith(PREFIX) ? (name.slice(PREFIX.length).split(":")[0] ?? null) : null;
}

/** Written last, so a cache that has it is whole. */
export const WHOLE = "/simulations/kept";

/** Where a simulation that is not on the device sends a visitor with no connection. */
export const NEEDS = "#needs=";
