import { cacheName, NEEDS, simulationIn, WHOLE } from "../src/app/simulations/kept-names";

export interface SimulationPacks {
  readonly build: string;
  /** Each simulation's page, then its own files. */
  readonly simulations: Readonly<Record<string, readonly string[]>>;
}

/**
 * Keeps simulations on the device one at a time (ADR 0066): each has a cache of its own, whole or
 * not counted, and a new version of the site brings the kept ones with it.
 */
export function simulationKeeper({ build, simulations }: SimulationPacks) {
  const ownerOf = new Map(
    Object.entries(simulations).flatMap(([id, urls]) => urls.map((url) => [url, id] as const)),
  );
  const current = new Set(Object.keys(simulations).map((id) => cacheName(id, build)));
  const underWay = new Map<string, Promise<void>>();

  const isWhole = async (name: string) =>
    (await caches.has(name)) && !!(await (await caches.open(name)).match(WHOLE));

  async function fetchAll(id: string): Promise<void> {
    const name = cacheName(id, build);
    if (await isWhole(name)) return;
    // All of it is fetched before any is written: half a simulation is no use to anyone.
    const files = await Promise.all(
      simulations[id]!.map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        return [url, response] as const;
      }),
    );
    const cache = await caches.open(name);
    await Promise.all(files.map(([url, response]) => cache.put(url, response)));
    await cache.put(WHOLE, new Response());
  }

  function keepOne(id: string): Promise<void> {
    const already = underWay.get(id);
    if (already) return already;
    const work = fetchAll(id).finally(() => underWay.delete(id));
    underWay.set(id, work);
    return work;
  }

  /** Keeps these simulations; a name that is not a simulation is passed over. */
  const keep = async (ids: readonly string[]) => {
    await Promise.all(ids.filter((id) => Object.hasOwn(simulations, id)).map(keepOne));
  };

  return {
    keep,
    /** Fetches this version of every simulation the device already keeps. */
    async renew() {
      const names = await caches.keys();
      const kept = await Promise.all(
        names.map(async (name) => {
          const id = simulationIn(name);
          return id !== null && (await isWhole(name)) ? id : null;
        }),
      );
      await keep([...new Set(kept.filter((id) => id !== null))]);
    },
    async clearOld() {
      const old = (await caches.keys()).filter(
        (name) => simulationIn(name) !== null && !current.has(name),
      );
      await Promise.all(old.map((name) => caches.delete(name)));
    },
    /** Whether an address is a simulation's page or a file only it uses. */
    owns: (pathname: string) => ownerOf.has(pathname),
    async answer(request: Request): Promise<Response> {
      const { pathname } = new URL(request.url);
      const id = ownerOf.get(pathname)!;
      const name = cacheName(id, build);
      if (await isWhole(name)) {
        // By its path alone: a share link's set-up is read in the page.
        const kept = await (await caches.open(name)).match(pathname, { ignoreVary: true });
        if (kept) return kept;
      }
      try {
        return await fetch(request);
      } catch (error) {
        if (request.mode !== "navigate") throw error;
        return Response.redirect(new URL(`/simulations${NEEDS}${id}`, request.url).href);
      }
    },
  };
}
