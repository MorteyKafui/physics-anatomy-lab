import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";
import { more, onDevice, openSim } from "./sims";

// Simulations are kept on a device once opened, or a topic at a time (ADR 0066).
test.describe.configure({ timeout: 120_000 });

const SIMS = [
  ["vibrating-string", "Vibrating string"],
  ["resonance-tube", "Resonance tube"],
  ["helmholtz-resonator", "Singing flask"],
] as const;

test("one opened once works with no connection; one never opened says what it needs", async ({
  page,
  context,
}) => {
  await openSim(page, "resonance-tube");
  await onDevice(page, "resonance-tube");
  await context.setOffline(true);

  // A share link's set-up, and a part that loads when it is first opened.
  const broken: string[] = [];
  page.on("requestfailed", (r) => broken.push(r.url()));
  await openSim(page, "resonance-tube", "?air=20");
  await more(page, "walk");
  expect(broken).toEqual([]);

  await page.goto(`${WEB}/simulations/helmholtz-resonator`);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  await expect(page.getByText("Singing flask is not on this device yet.")).toBeVisible();
  await page.getByRole("button", { name: "Keep every simulation offline" }).click();
  await expect(page.getByText("They could not be kept.")).toBeVisible();
});

test("a topic kept from the Simulations page opens with no connection", async ({
  page,
  context,
}) => {
  await page.goto(`${WEB}/simulations`);
  await page
    .getByRole("group", { name: "Filter by topic" })
    .getByRole("button", { name: /Waves and sound/ })
    .click();
  await page.getByRole("button", { name: "Keep this topic offline" }).click();
  await expect(page.getByRole("button", { name: "On this device", exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await context.setOffline(true);
  for (const [id, name] of SIMS) {
    await openSim(page, id);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
});

test("a browser that cannot keep them says so at once", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  await page.goto(`${WEB}/simulations`);
  await page.getByRole("button", { name: "Keep every simulation offline" }).click();
  await expect(page.getByText("They could not be kept.")).toBeVisible();
  await context.close();
});
