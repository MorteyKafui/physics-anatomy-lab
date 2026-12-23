import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { simulationKeeper, type SimulationPacks } from "../pwa/simulations";
import { filesByPage, simulationPacks, type Built } from "../scripts/simulation-packs";
import { cacheName, WHOLE } from "../src/app/simulations/kept-names";

// ADR 0066: which files are one simulation's own, and keeping them on the device.

describe("a simulation's own files", () => {
  const built: Built = {
    files: new Map([
      ["chunks/shared.js", ""],
      ["chunks/tube.js", 'load("static/chunks/tube-panel.js")'],
      ["chunks/tube-panel.js", ""],
      ["chunks/string.js", ""],
      ["chunks/shelf.css", "url(../media/tube-back.1a.webp) url(../media/tube-long-back.2b.webp)"],
      ["media/tube-back.1a.webp", ""],
      ["media/tube-long-back.2b.webp", ""],
      ["chunks/orphan.js", ""],
    ]),
    pages: new Map([
      ["/", '"static/chunks/shared.js" "static/chunks/string.js"'],
      ["/simulations/tube", '"static/chunks/shared.js","static/chunks/tube.js" shelf.css'],
      ["/simulations/string", '"static/chunks/shared.js" string.js shelf.css'],
    ]),
  };

  test("are what no other page can ask for, found through the files that load them", () => {
    expect(simulationPacks(built, ["tube"]).tube).toEqual([
      "chunks/tube-panel.js",
      "chunks/tube.js",
      "media/tube-back.1a.webp",
    ]);
  });

  test("leave out what another page shares, and what nothing seems to ask for", () => {
    expect(simulationPacks(built, ["string"]).string).toEqual([]);
    expect([...filesByPage(built).values()].some((s) => s.has("chunks/orphan.js"))).toBe(false);
  });

  test("a simulation the build does not list stops the build", () => {
    expect(() => simulationPacks(built, ["flask"])).toThrow("the build lists no files");
  });
});

describe("keeping simulations", () => {
  const TUBE = "/simulations/tube";
  const site = (build: string): SimulationPacks => ({
    build,
    simulations: { tube: [TUBE, `/tube.${build}.js`], string: ["/simulations/string"] },
  });
  const path = (r: string | Request) =>
    new URL(typeof r === "string" ? r : r.url, "http://pa").pathname;
  const real = { caches: globalThis.caches, fetch: globalThis.fetch };
  let stored: Map<string, Map<string, Response>>;
  let online: (path: string) => boolean;
  let fetched: string[];

  beforeEach(() => {
    stored = new Map();
    fetched = [];
    online = () => true;
    globalThis.caches = {
      has: async (n: string) => stored.has(n),
      keys: async () => [...stored.keys()],
      delete: async (n: string) => stored.delete(n),
      open: async (n: string) => {
        if (!stored.has(n)) stored.set(n, new Map());
        const cache = stored.get(n)!;
        return {
          match: async (r: string | Request) => cache.get(path(r))?.clone(),
          put: async (r: string | Request, res: Response) => void cache.set(path(r), res),
        };
      },
    } as unknown as CacheStorage;
    globalThis.fetch = (async (r: string | Request) => {
      if (!online(path(r))) throw new TypeError("Failed to fetch");
      fetched.push(path(r));
      return new Response(path(r));
    }) as unknown as typeof fetch;
  });
  afterEach(() => Object.assign(globalThis, real));

  const visit = (p: string) =>
    ({ url: `http://pa${p}`, mode: "navigate", method: "GET" }) as unknown as Request;

  test("a kept simulation answers with no connection, whatever its link's set-up", async () => {
    const keeper = simulationKeeper(site("a"));
    await Promise.all([keeper.keep(["tube", "no-such-thing"]), keeper.keep(["tube"])]);
    expect(fetched.sort()).toEqual([TUBE, "/tube.a.js"]);
    online = () => false;
    expect(await (await keeper.answer(visit(`${TUBE}?air=13`))).text()).toBe(TUBE);
  });

  test("one that is not kept sends its visitor to the Simulations page, which says why", async () => {
    online = () => false;
    const answer = await simulationKeeper(site("a")).answer(visit(TUBE));
    expect(answer.status).toBe(302);
    expect(answer.headers.get("location")).toBe("http://pa/simulations#needs=tube");
  });

  test("half a simulation is not kept", async () => {
    online = (p) => p !== "/tube.a.js";
    await expect(simulationKeeper(site("a")).keep(["tube"])).rejects.toThrow();
    expect(stored.size).toBe(0);
  });

  test("a new version brings the kept ones with it, and only those", async () => {
    await simulationKeeper(site("a")).keep(["tube"]);
    const next = simulationKeeper(site("b"));
    await next.renew();
    await next.clearOld();
    expect([...stored.keys()]).toEqual([cacheName("tube", "b")]);
    expect([...stored.get(cacheName("tube", "b"))!.keys()].sort()).toEqual(
      [TUBE, WHOLE, "/tube.b.js"].sort(),
    );
  });

  test("a new version that cannot bring them does not take over, and the old ones stay", async () => {
    await simulationKeeper(site("a")).keep(["tube"]);
    online = (p) => p !== "/tube.b.js";
    await expect(simulationKeeper(site("b")).renew()).rejects.toThrow();
    expect([...stored.keys()]).toEqual([cacheName("tube", "a")]);
  });
});
