/**
 * Simulations kept on this device for when there is no connection (ADR 0066). The service worker
 * does the keeping (pwa/simulations.ts); this asks it, and reads what is already here.
 */
import { simulationIn, WHOLE } from "./kept-names";

/** Longer than a simulation takes on slow 4G; past it, something is wrong. */
const PATIENCE_MS = 60_000;

/** Asks for these simulations to be kept. False when they could not be. */
export async function keepSimulations(ids: readonly string[]): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  // Never settles where nothing registers a worker (development), so it waits only so long.
  const late = new Promise<false>((resolve) => setTimeout(() => resolve(false), PATIENCE_MS));
  const asked = navigator.serviceWorker.ready.then(
    ({ active }) =>
      new Promise<boolean>((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = (e) => resolve(e.data === true);
        active?.postMessage({ keep: ids }, [port2]);
      }),
  );
  return Promise.race([asked, late]);
}

/** Whether this browser runs the worker that keeps things: some private windows do not. */
export async function canKeep(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  return !!(await navigator.serviceWorker.getRegistration());
}

/** The simulations that are whole on this device. */
export async function keptSimulations(): Promise<ReadonlySet<string>> {
  if (!("caches" in window)) return new Set();
  const kept = new Set<string>();
  for (const name of await caches.keys()) {
    const id = simulationIn(name);
    if (id !== null && (await caches.match(WHOLE, { cacheName: name }))) kept.add(id);
  }
  return kept;
}
