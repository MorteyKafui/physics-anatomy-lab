/// <reference lib="webworker" />
import { CacheFirst, NetworkFirst, Serwist, type PrecacheEntry } from "serwist";

import { simulationKeeper, type SimulationPacks } from "./simulations";

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: (PrecacheEntry | string)[];
  /** Each simulation's own files, written in by scripts/build-sw.ts. */
  __SIMULATIONS: SimulationPacks;
};

const keeper = simulationKeeper(self.__SIMULATIONS);

/**
 * The offline service worker (master plan, "Offline": an installable PWA; AGENTS.md rule 5).
 * At install it precaches the app: Next's static assets, every prerendered page (the lab, the
 * notebook, the review, the report, the print sheets, the exam) and the report's fonts, so after
 * one visit everything works with no connection. The lab never waits on the network: attempts
 * live in IndexedDB.
 *
 * A simulation's own files are kept once it is opened or asked for (ADR 0066, ./simulations.ts).
 */
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      // The client router's page payloads (?_rsc=…) always come from the network. Offline the
      // fetch fails, the router loads the page itself, and that comes from the precache below.
      matcher: ({ request, url }) => request.headers.has("RSC") || url.searchParams.has("_rsc"),
      handler: new NetworkFirst({ cacheName: "pages-rsc", networkTimeoutSeconds: 4 }),
    },
    {
      // A simulation's page and its own files: from this device where it is kept.
      matcher: ({ request, url, sameOrigin }) =>
        sameOrigin && request.method === "GET" && keeper.owns(url.pathname),
      handler: ({ request }) => keeper.answer(request),
    },
    {
      // A page not in the precache: the network when there is one, the last copy when not.
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkFirst({ cacheName: "pages", networkTimeoutSeconds: 4 }),
    },
    {
      // Anything else of ours: from the cache once fetched (it is versioned by its name).
      matcher: ({ request, sameOrigin }) => sameOrigin && request.method === "GET",
      handler: new CacheFirst({ cacheName: "assets" }),
    },
  ],
});

serwist.addEventListeners();

// A new version takes over with the simulations this device keeps, or not at all: their old pages
// ask for shared files that the old version's list is about to take with it.
self.addEventListener("install", (event) => event.waitUntil(keeper.renew()));
self.addEventListener("activate", (event) => event.waitUntil(keeper.clearOld()));
self.addEventListener("message", (event) => {
  const { keep } = (event.data ?? {}) as { keep?: unknown };
  if (!Array.isArray(keep)) return;
  const [port] = event.ports;
  event.waitUntil(
    keeper.keep(keep.map(String)).then(
      () => port?.postMessage(true),
      () => port?.postMessage(false),
    ),
  );
});

// Earlier workers kept the old API's answers (about a signed-in person) in "assets".
// Clear any still on a shared computer when this one takes over.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) {
          if (new URL(request.url).pathname.startsWith("/api/")) await cache.delete(request);
        }
      }
    })(),
  );
});
