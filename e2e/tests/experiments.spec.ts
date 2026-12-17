import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";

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

test("the practicals page lists every lab: a picture, a title and its aim; the card opens the lab and Read more its page", async ({
  page,
}) => {
  await page.goto(`${WEB}/experiments`);
  const cards = page.getByRole("list", { name: "Every experiment" }).getByRole("listitem");
  await expect(cards).toHaveCount(IDS.length);
  for (const [i, id] of IDS.entries()) {
    const card = cards.nth(i);
    await expect(card.getByRole("link")).toHaveCount(2);
    await expect(card.getByRole("link").first()).toHaveAttribute("href", `/lab/${id}`);
    await expect(card.getByRole("link", { name: /^Read more about / })).toHaveAttribute(
      "href",
      `/experiments/${id}`,
    );
    await expect(card.getByRole("img")).toHaveCount(1);
  }
  // Read more opens the practical's own page.
  await cards
    .first()
    .getByRole("link", { name: /^Read more about / })
    .click();
  await expect(page).toHaveURL(`${WEB}/experiments/${IDS[0]}`, { timeout: 20_000 });
  await page.goBack();
  // The title's link covers the rest of the card: a click on it elsewhere opens the lab.
  await cards.first().click({ position: { x: 40, y: 120 } });
  await expect(page).toHaveURL(`${WEB}/lab/${IDS[0]}`, { timeout: 20_000 });
});

test("the topic chips show only that topic's practicals", async ({ page }) => {
  await page.goto(`${WEB}/experiments`);
  const filter = page.getByRole("group", { name: "Filter by topic" });
  const shown = page.getByRole("list", { name: "Every experiment" }).locator("li:visible");
  await expect(filter.getByRole("button", { name: "All 6" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await filter.getByRole("button", { name: "Light 2" }).click();
  await expect(shown).toHaveCount(2);
  await expect(shown.first()).toHaveAttribute("data-practical", "converging-lens");
  await expect(filter.getByRole("button", { name: "Light 2" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await filter.getByRole("button", { name: "Mechanics 1" }).click();
  await expect(shown).toHaveCount(1);
  await filter.getByRole("button", { name: "All 6" }).click();
  await expect(shown).toHaveCount(IDS.length);
  // Every topic in the plan has a chip; one with no practicals yet says so.
  await expect(filter.getByRole("button")).toHaveCount(8);
  await filter.getByRole("button", { name: "Waves and sound 0" }).click();
  await expect(shown).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(
    "Experiments for waves and sound are coming soon.",
  );
});

test("a topic in the address opens the practicals on that topic", async ({ page }) => {
  await page.goto(`${WEB}/experiments?topic=heat`);
  const filter = page.getByRole("group", { name: "Filter by topic" });
  await expect(filter.getByRole("button", { name: "Heat 2" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("list", { name: "Every experiment" }).locator("li:visible"),
  ).toHaveCount(2);
});

test("the header's topic menus list each topic's experiments", async ({ page, isMobile }) => {
  test.skip(isMobile, "below 1024px the topics are in the menu");
  await page.goto(`${WEB}/experiments`);
  const topics = page.getByRole("navigation", { name: "Experiments by topic" });
  await expect(topics.getByRole("button")).toHaveCount(7);
  await topics.getByRole("button", { name: "Heat" }).click();
  await expect(
    topics.getByRole("link", { name: "The method of mixtures", exact: true }),
  ).toHaveAttribute("href", "/lab/method-of-mixtures");
  await topics.getByRole("link", { name: "All heat experiments" }).click();
  await expect(page).toHaveURL(`${WEB}/experiments?topic=heat`);
  await topics.getByRole("button", { name: "Modern physics" }).click();
  await expect(topics.getByText("Coming soon").filter({ visible: true })).toHaveCount(1);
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
  for (const [name, id] of [
    ["Vibrating string", "vibrating-string"],
    ["Resonance tube", "resonance-tube"],
    ["Singing flask", "helmholtz-resonator"],
  ])
    await expect(topics.getByRole("link", { name })).toHaveAttribute("href", `/simulations/${id}`);
  await expect(topics.getByText("Coming next").filter({ visible: true })).toHaveCount(0);
  await expect(topics.getByText("Coming soon").filter({ visible: true })).toHaveCount(1);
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
  for (const [name, id] of [
    ["Vibrating string", "vibrating-string"],
    ["Resonance tube", "resonance-tube"],
  ])
    await expect(topics.getByRole("link", { name })).toHaveAttribute("href", `/simulations/${id}`);
  await expect(topics.getByRole("link", { name: "Singing flask" })).toHaveCount(0);
  await expect(topics.getByText("Singing flask").filter({ visible: true })).toHaveCount(1);
  await expect(topics.getByText("Coming next").filter({ visible: true })).toHaveCount(1);
  await expect(topics.getByText("Coming soon").filter({ visible: true })).toHaveCount(0);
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
  await expect(page.locator('footer a[href="/simulations"]')).toHaveText("Simulations");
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
      (await page.locator('script[type="application/ld+json"]').textContent())!,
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

test("the sitemap lists every page, and robots keeps the lab's screens out", async ({
  request,
}) => {
  const sitemap = await (await request.get(`${WEB}/sitemap.xml`)).text();
  for (const id of IDS) expect(sitemap).toContain(`/experiments/${id}</loc>`);
  const robots = await (await request.get(`${WEB}/robots.txt`)).text();
  expect(robots).toContain("Disallow: /lab/");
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
