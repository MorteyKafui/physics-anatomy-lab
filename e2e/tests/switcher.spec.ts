import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { openSim } from "./sims";

// The list that opens from a simulation's name, to search and to go to another one.
const shelf = (page: Page) => page.getByRole("dialog", { name: "Choose a simulation" });
const cards = (page: Page) =>
  shelf(page).getByRole("list", { name: "Choose a simulation" }).getByRole("link");
const names = async (page: Page) =>
  (await cards(page).locator("> span:nth-child(2)").allTextContents()).map((n) => n.trim());
const plain = (n: string) => n.replace(/^the /i, "");
const sorted = (list: string[]) =>
  [...list].sort((a, b) => plain(a).localeCompare(plain(b), "en-GB"));
async function open(page: Page) {
  await openSim(page, "ripple-tank");
  await page.getByRole("button", { name: "Ripple tank", exact: true }).click();
  await expect(cards(page).first()).toBeVisible();
}

test("every simulation is listed from A to Z by name, whatever its topic, and in each topic", async ({
  page,
}) => {
  await open(page);
  const all = await names(page);
  expect(all.length).toBeGreaterThan(20);
  expect(all).toEqual(sorted(all));
  expect(all.indexOf("Doppler effect")).toBeLessThan(all.indexOf("Electric field"));
  await expect(shelf(page).locator('[aria-current="page"]')).toContainText("Ripple tank");
  let seen = 0;
  for (const topic of [
    "Electricity and magnetism",
    "Heat",
    "Light",
    "Mechanics",
    "Modern physics",
    "Waves and sound",
  ]) {
    await shelf(page).getByRole("button", { name: topic, exact: true }).click();
    const some = await names(page);
    expect(some.length, topic).toBeGreaterThan(0);
    expect(some).toEqual(sorted(some));
    seen += some.length;
  }
  expect(seen).toBe(all.length);
});

test("it is searched by name, by topic and by what is taught, and opens the one chosen", async ({
  page,
}) => {
  await open(page);
  const search = shelf(page).getByRole("searchbox", { name: "Search simulations" });
  await search.fill("doppler");
  await expect(cards(page)).toHaveCount(1);
  await search.fill("Faraday");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Magnet and coil");
  await search.fill("magnetism");
  const topic = await names(page);
  expect(topic).toContain("Lamps in series and parallel");
  expect(topic).toEqual(sorted(topic));
  await search.fill("magnet");
  await expect(cards(page).filter({ hasText: "Lamps in series" })).toHaveCount(0);
  await expect(cards(page).filter({ hasText: "Magnet and coil" })).toHaveCount(1);
  await search.fill("zzz");
  await expect(cards(page)).toHaveCount(0);
  await expect(shelf(page).getByRole("status")).toContainText("zzz");
  await search.fill("doppler");
  await cards(page).click();
  await expect(page).toHaveURL(`${WEB}/simulations/doppler-effect`);
  await expect(page.getByRole("heading", { level: 1, name: /Doppler effect/ })).toBeVisible();
});

test("every one in the list opens its own simulation", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  for (const link of await cards(page).all()) {
    const href = (await link.getAttribute("href"))!;
    const name = (await link.locator("> span:nth-child(2)").textContent())!.trim();
    const html = await (await page.request.get(`${WEB}${href}`)).text();
    expect(html, href).toContain(`<title>${name}`);
  }
});

test("it fits its window, with the longer topic's name", async ({ page }) => {
  await open(page);
  expect(await shelf(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
  const button = shelf(page).getByRole("button", { name: "Electricity and magnetism" });
  await expect(button).toBeInViewport({ ratio: 1 });
});
