import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";

// What search engines, link previews and AI agents read (ADR 0072), without running any script.

const path = (url: string) => new URL(url).pathname;
const first = (html: string, re: RegExp) => re.exec(html)?.[1] ?? "";
const property = (html: string, name: string) =>
  first(html, new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`));

const sitemapPaths = (xml: string) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => path(m[1]!));

test("every page in the sitemap describes itself, and no two say the same", async ({ request }) => {
  test.setTimeout(90_000);
  const paths = sitemapPaths(await (await request.get(`${WEB}/sitemap.xml`)).text());
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const p of paths) {
    const response = await request.get(WEB + p);
    expect(response.status(), p).toBe(200);
    expect(response.headers()["x-robots-tag"], p).toBeUndefined();
    const html = await response.text();
    expect(property(html, "robots"), p).not.toContain("noindex");

    const title = first(html, /<title>([^<]+)<\/title>/);
    const description = property(html, "description");
    expect(title, p).toContain("Physics Anatomy");
    expect(description.length, `${p}: ${description}`).toBeGreaterThan(50);
    expect(description.length, `${p}: ${description}`).toBeLessThan(200);
    // A placeholder nobody filled in.
    expect(title + description, p).not.toMatch(/\{\w+\}/);
    titles.add(title);
    descriptions.add(description);

    const canonical = first(html, /<link rel="canonical" href="([^"]+)"/);
    expect(path(canonical), p).toBe(p);
    expect(property(html, "og:url"), p).toBe(canonical);
    expect(property(html, "og:description"), p).toBe(description);
    expect(property(html, "twitter:title"), p).toBe(property(html, "og:title"));
    expect(path(property(html, "twitter:image")), p).toBe(path(property(html, "og:image")));
    expect(html.match(/<h1[\s>]/g), p).toHaveLength(1);
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
});

test("every simulation is in the sitemap, with its own data and social card", async ({
  request,
}) => {
  const list = await (await request.get(`${WEB}/simulations`)).text();
  const linked = [...new Set(list.match(/(?<=href=")\/simulations\/[a-z-]+(?=")/g))];
  expect(linked.length).toBeGreaterThan(0);
  const paths = sitemapPaths(await (await request.get(`${WEB}/sitemap.xml`)).text());
  for (const p of linked) {
    expect(paths).toContain(p);
    const html = await (await request.get(WEB + p)).text();
    const data = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(
      (m) => JSON.parse(m[1]!) as Record<string, unknown>,
    );
    expect(data.map((d) => d["@type"])).toEqual(["LearningResource", "BreadcrumbList"]);
    expect(path(data[0]!.url as string)).toBe(p);
    const card = await request.get(WEB + path(property(html, "og:image")));
    expect(card.headers()["content-type"], p).toContain("image/png");
    const picture = await request.get(WEB + path(data[0]!.image as string));
    expect(picture.ok(), p).toBe(true);
  }
});

test("the homepage gives search engines the site's name", async ({ request }) => {
  const html = await (await request.get(WEB)).text();
  const data = JSON.parse(
    first(html, /<script type="application\/ld\+json">([^<]+)<\/script>/),
  ) as {
    "@graph": Record<string, unknown>[];
  };
  expect(data["@graph"]).toMatchObject([
    { "@type": "WebSite", name: "Physics Anatomy" },
    { "@type": "Organization", name: "Physics Anatomy" },
  ]);
});

test("the lab's screens may be opened by a crawler, and ask not to be listed", async ({
  request,
}) => {
  for (const p of ["/lab/simple-pendulum", "/lab/ohms-law/check"])
    expect((await request.get(WEB + p)).headers()["x-robots-tag"], p).toBe("noindex");
});

test("llms.txt links every experiment and simulation", async ({ request }) => {
  const text = await (await request.get(`${WEB}/llms.txt`)).text();
  expect(text).toMatch(/^# Physics Anatomy\n\n> /);
  const linked = [...text.matchAll(/\]\((http[^)]+)\)/g)].map((m) => path(m[1]!));
  const paths = sitemapPaths(await (await request.get(`${WEB}/sitemap.xml`)).text());
  for (const p of paths.filter((x) => /^\/(experiments|simulations)\/./.test(x)))
    expect(linked).toContain(p);
});
