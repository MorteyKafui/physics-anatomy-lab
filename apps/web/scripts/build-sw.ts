/**
 * After `next build`: bundle pwa/sw.ts and inject the precache list, written to public/sw.js.
 *
 * The list is Next's own output, so nothing is listed by hand: every file under .next/static
 * (served at /_next/static/…, named by content), every page the app has
 * (.next/app-path-routes-manifest.json), with each dynamic page expanded by its own
 * generateStaticParams, every file route Next prerendered (.next/prerender-manifest.json), except
 * the ones only crawlers read, and the public files the app needs offline (the report's fonts).
 * Pages are versioned by the build id.
 *
 * Each simulation's page and its own files are left out of that list and written beside it, so
 * they are kept only on a device that opens or asks for that simulation (ADR 0066).
 *
 * Pages render on each request, for their CSP nonce (src/proxy.ts), so Next no longer prerenders
 * them; the service worker fetches each one when it installs, exactly as before.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { injectManifest } from "@serwist/build";

import { SIMULATIONS, SIMULATIONS_HREF, simulationHref } from "../src/app/_landing/simulations";
import { readBuilt, simulationPacks } from "./simulation-packs";

const NEXT = ".next";
const BUNDLED = "pwa/.sw.bundled.js";
const buildId = readFileSync(join(NEXT, "BUILD_ID"), "utf8").trim();
const prerendered = JSON.parse(readFileSync(join(NEXT, "prerender-manifest.json"), "utf8")) as {
  routes: Record<string, unknown>;
};
const appPaths = JSON.parse(
  readFileSync(join(NEXT, "app-path-routes-manifest.json"), "utf8"),
) as Record<string, string>;

/** A page's addresses: itself, or one per entry its generateStaticParams returns. */
async function addresses(entry: string, route: string): Promise<string[]> {
  if (!route.includes("[")) return [route];
  const page = (await import(join(process.cwd(), "src/app", `${entry}.tsx`))) as {
    generateStaticParams?: () => Record<string, string>[] | Promise<Record<string, string>[]>;
  };
  if (!page.generateStaticParams) throw new Error(`${route} has no generateStaticParams`);
  return (await page.generateStaticParams()).map((params) =>
    route.replace(/\[(\w+)\]/g, (_, name: string) => {
      const value = params[name];
      if (!value) throw new Error(`${route}: generateStaticParams gave no ${name}`);
      return value;
    }),
  );
}

const pages = await Promise.all(
  Object.entries(appPaths)
    .filter(([entry]) => entry.endsWith("/page"))
    .map(([entry, route]) => addresses(entry, route)),
);
// Social cards, the sitemap, robots.txt and llms.txt are for crawlers and link previews, never needed
// offline, so they stay out of the offline pack.
const forCrawlers =
  /(^|\/)(opengraph-image|twitter-image)$|^\/(sitemap\.xml|robots\.txt|llms\.txt|social\/.+)$/;
const routes = [...new Set([...pages.flat(), ...Object.keys(prerendered.routes)])]
  .filter((r) => !r.startsWith("/_") && !forCrawlers.test(r))
  .sort();

const own = simulationPacks(
  readBuilt(NEXT),
  SIMULATIONS.filter((s) => s.live).map((s) => s.id),
);
const simulationPages = new Set(SIMULATIONS.map((s) => simulationHref(s.id)));

const bundle = await Bun.build({ entrypoints: ["pwa/sw.ts"], target: "browser", minify: true });
if (!bundle.success) {
  console.error(bundle.logs);
  process.exit(1);
}
const PLACE = "self.__SIMULATIONS";
const worker = await bundle.outputs[0]!.text();
if (worker.split(PLACE).length !== 2) throw new Error(`pwa/sw.ts must name ${PLACE} once`);
const packs = {
  build: buildId,
  simulations: Object.fromEntries(
    Object.entries(own).map(([id, files]) => [
      id,
      [`${SIMULATIONS_HREF}/${id}`, ...files.map((f) => `/_next/static/${f}`)],
    ]),
  ),
};
await Bun.write(
  BUNDLED,
  worker.replace(PLACE, () => JSON.stringify(packs)),
);
// The same list on its own, for the tests that measure it.
await Bun.write(join(NEXT, "simulation-packs.json"), JSON.stringify(packs, null, 2));

/**
 * Next's polyfills are for browsers without JavaScript modules (the page marks them `nomodule`), and
 * none of those has service workers: whoever keeps this pack would never run them.
 */
const { polyfillFiles } = JSON.parse(readFileSync(join(NEXT, "build-manifest.json"), "utf8")) as {
  polyfillFiles: string[];
};

const statics = await injectManifest({
  swSrc: BUNDLED,
  swDest: "public/sw.js",
  globDirectory: join(NEXT, "static"),
  globPatterns: ["**/*.{js,css,woff2,woff,png,svg,webp,ico,json}"],
  globIgnores: [
    ...polyfillFiles.map((f) => f.replace(/^static\//, "")),
    ...Object.values(own).flat(),
  ],
  modifyURLPrefix: { "": "/_next/static/" },
  additionalPrecacheEntries: [
    ...routes
      .filter((url) => !simulationPages.has(url as ReturnType<typeof simulationHref>))
      .map((url) => ({ url, revision: buildId })),
    ...["NotoSans-Regular.ttf", "NotoSans-Bold.ttf"].map((f) => ({
      url: `/fonts/noto-sans/${f}`,
      revision: buildId,
    })),
  ],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
});
for (const w of statics.warnings) console.warn(w);
console.log(
  `service worker: ${routes.length - simulationPages.size} pages and ${statics.count} files precached ` +
    `(${(statics.size / 1024 / 1024).toFixed(2)} MB of static files); kept when opened: ` +
    Object.entries(own)
      .map(([id, files]) => `${id} (${files.length} files)`)
      .join(", "),
);
