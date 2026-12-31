import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";
import { SIMS } from "./sims";

// The experiment pages (docs/content/experiment-pages-brief.md; ExperimentPage.dc.html).
const IDS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
];

const pngSize = (body: Buffer) => [body.readUInt32BE(16), body.readUInt32BE(20)];

/** The Experiments page's cards, in the order of its topics. */
const BY_TOPIC = [
  "ohms-law",
  "method-of-mixtures",
  "method-of-mixtures-solid",
  "converging-lens",
  "converging-lens-pins",
  "simple-pendulum",
];

test("the Experiments page lists every lab by topic: a picture, a title and its aim; the card opens the lab and Read more its page", async ({
  page,
}) => {
  await page.goto(`${WEB}/experiments`);
  const cards = page.locator("[data-card]");
  await expect(cards).toHaveCount(IDS.length);
  await expect(page.locator("main h2:visible")).toHaveText([
    "Electricity and magnetism",
    "Heat",
    "Light",
    "Mechanics",
  ]);
  for (const [i, id] of BY_TOPIC.entries()) {
    const card = cards.nth(i);
    await expect(card).toHaveAttribute("data-card", id);
    await expect(card.getByRole("link")).toHaveCount(2);
    await expect(card.getByRole("link").first()).toHaveAttribute("href", `/lab/${id}`);
    await expect(card.getByRole("link", { name: /^Read more about / })).toHaveAttribute(
      "href",
      `/experiments/${id}`,
    );
    await expect(card.getByRole("img")).toHaveCount(1);
  }
  // Read more opens the experiment's own page.
  await cards
    .first()
    .getByRole("link", { name: /^Read more about / })
    .click();
  await expect(page).toHaveURL(`${WEB}/experiments/${BY_TOPIC[0]}`, { timeout: 20_000 });
  await page.goBack();
  // The title's link covers the rest of the card: a click on it elsewhere opens the lab.
  await cards.first().click({ position: { x: 40, y: 60 } });
  await expect(page).toHaveURL(`${WEB}/lab/${BY_TOPIC[0]}`, { timeout: 20_000 });
});

test("a topic's button shows only its experiments, and one with none yet has no button", async ({
  page,
}) => {
  await page.goto(`${WEB}/experiments`);
  const filter = page.getByRole("group", { name: "Filter by topic" });
  const topic = (name: string) => filter.getByRole("button", { name, exact: true });
  const shown = page.locator("[data-card]:visible");
  await expect(topic("All")).toHaveAttribute("aria-pressed", "true");
  await topic("Light").click();
  await expect(shown).toHaveCount(2);
  await expect(shown.first()).toHaveAttribute("data-card", "converging-lens");
  await expect(topic("Light")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/\?topic=light$/);
  // All, and each topic with an experiment: every one of them shows something.
  await expect(filter.getByRole("button")).toHaveText([
    "All",
    "Electricity and magnetism",
    "Heat",
    "Light",
    "Mechanics",
  ]);
  for (const button of await filter.getByRole("button").all()) {
    await button.click();
    await expect(shown).not.toHaveCount(0);
  }
  await topic("All").click();
  await expect(shown).toHaveCount(IDS.length);
  await expect(page).toHaveURL(`${WEB}/experiments`);
  // An old link to a topic with none shows them all.
  await page.goto(`${WEB}/experiments?topic=waves`);
  await expect(topic("All")).toHaveAttribute("aria-pressed", "true");
  await expect(shown).toHaveCount(IDS.length);
});

test("a topic in the address opens the experiments on that topic", async ({ page }) => {
  await page.goto(`${WEB}/experiments?topic=heat`);
  await expect(
    page
      .getByRole("group", { name: "Filter by topic" })
      .getByRole("button", { name: "Heat", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-card]:visible")).toHaveCount(2);
});

test("the search finds an experiment by a word that is not on its card", async ({ page }) => {
  await page.goto(`${WEB}/experiments`);
  const search = page.getByRole("searchbox", { name: "Find an experiment" });
  await search.fill("specific heat");
  await expect(page.locator("[data-card]:visible")).toHaveCount(1);
  await expect(page.locator("main").getByText("1 experiment found")).toBeAttached();
  await search.fill("parallax");
  await expect(page.locator("[data-card]:visible")).toHaveAttribute(
    "data-card",
    "converging-lens-pins",
  );
});

test("the header's topic menus list each topic's experiments", async ({ page, isMobile }) => {
  test.skip(isMobile, "below 1024px the topics are in the menu");
  await page.goto(`${WEB}/experiments`);
  const topics = page.getByRole("navigation", { name: "Experiments by topic" });
  // Every topic with an experiment or a simulation; Measurement has neither yet.
  await expect(topics.getByRole("button")).toHaveText([
    "Electricity and magnetism",
    "Heat",
    "Light",
    "Mechanics",
    "Modern physics",
    "Waves and sound",
  ]);
  await topics.getByRole("button", { name: "Heat" }).click();
  await expect(
    topics.getByRole("link", { name: "The method of mixtures", exact: true }),
  ).toHaveAttribute("href", "/lab/method-of-mixtures");
  await topics.getByRole("link", { name: "All heat experiments" }).click();
  await expect(page).toHaveURL(`${WEB}/experiments?topic=heat`);
});

test("no menu or footer names a topic with nothing in it", async ({ page, isMobile }) => {
  await page.goto(`${WEB}/experiments`);
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  for (const part of ["header", "footer"]) {
    await expect(page.locator(part).getByText("Heat", { exact: true }), part).not.toHaveCount(0);
    await expect(page.locator(part).getByText("Measurement"), part).toHaveCount(0);
  }
});

test("Waves and sound lists the simulations, each linked (ADR 0049)", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "below 1024px the topics are in the menu");
  await page.goto(`${WEB}/experiments`);
  const topics = page.getByRole("navigation", { name: "Experiments by topic" });
  await topics.getByRole("button", { name: "Waves and sound" }).click();
  await expect(topics.getByText("Simulations").filter({ visible: true })).toHaveCount(1);
  for (const { name, id } of SIMS.filter((s) => s.topic === "waves"))
    await expect(topics.getByRole("link", { name })).toHaveAttribute("href", `/simulations/${id}`);
  await expect(topics.getByText("Coming next").filter({ visible: true })).toHaveCount(0);
});

test("Simulations is in the main navigation on every page, and in the footer", async ({ page }) => {
  for (const path of ["/", "/experiments", "/about"]) {
    await page.goto(`${WEB}${path}`);
    // On a phone the main nav is behind the menu button, so this reads the header's markup.
    await expect(page.locator('header a[href="/simulations"]').first(), path).toHaveText(
      "Simulations",
    );
  }
  await page.goto(WEB);
  await expect(
    page
      .getByRole("contentinfo", { name: "Site" })
      .getByRole("navigation", { name: "Explore" })
      .getByRole("link", { name: "Simulations" }),
  ).toHaveAttribute("href", "/simulations");
});

test("the header has no account links, and Experiments is the current page", async ({ page }) => {
  await page.goto(`${WEB}/experiments`);
  // On a phone the main nav is behind the menu button, so this reads the header's markup.
  await expect(page.locator('header a[aria-current="page"]')).toHaveText("Experiments");
  await expect(page.locator('header a[aria-current="page"]')).toHaveAttribute(
    "href",
    "/experiments",
  );
  await expect(page.getByRole("link", { name: /log in|sign up/i })).toHaveCount(0);
});

for (const id of IDS) {
  test(`${id}: its page, its LearningResource and its social card`, async ({ page, request }) => {
    await page.goto(`${WEB}/experiments/${id}`);
    const title = (await page.getByRole("heading", { level: 1 }).textContent())!;
    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').first().textContent())!,
    ) as Record<string, unknown>;
    expect(ld).toMatchObject({
      "@type": "LearningResource",
      name: title,
      inLanguage: "en-GB",
      isAccessibleForFree: true,
      learningResourceType: "Virtual laboratory",
    });
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`/experiments/${id}$`),
    );
    await expect(
      page.getByRole("main").getByRole("link", { name: "Open the lab" }),
    ).toHaveAttribute("href", `/lab/${id}`);
    await expect(page.locator("[data-model-card]")).toContainText("How it is checked:");

    const card = await request.get(`${WEB}/experiments/${id}/opengraph-image`);
    expect(card.headers()["content-type"]).toContain("image/png");
    expect(pngSize(await card.body())).toEqual([1200, 630]);
  });
}

test("the sitemap lists every page, and robots points to it", async ({ request }) => {
  const sitemap = await (await request.get(`${WEB}/sitemap.xml`)).text();
  for (const id of IDS) expect(sitemap).toContain(`/experiments/${id}</loc>`);
  const robots = await (await request.get(`${WEB}/robots.txt`)).text();
  expect(robots).toMatch(/Sitemap: .+\/sitemap\.xml/);
});

test("every link on an experiment page goes somewhere real", async ({ page, request }) => {
  // Each link is a page rendered on its request (ADR 0046); with the whole suite running against
  // one local server, ten of them can take longer than the default 30 s. Alone it takes about 6 s.
  test.setTimeout(90_000);
  await page.goto(`${WEB}/experiments/converging-lens`);
  const hrefs = await page
    .locator("main a[href]")
    .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  for (const href of hrefs) {
    const r = await request.get(new URL(href, WEB).href, { headers: { connection: "close" } });
    expect(r.status(), href).toBe(200);
  }
});
