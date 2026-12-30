import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";

// The simulation screen's first-run tour (Tour.dc.html's look): offered once, skippable,
// replayable from Help, the same on a phone.
const SIM = `${WEB}/simulations/vibrating-string`;
// The vibrating string's own words for each stop (sim.tour.vibrating-string.*); Help keeps the
// screen's.
const STOPS = [
  "The sonometer",
  "Load, length, wire and fork",
  "See the standing wave",
  "Slow time down",
  "The note against the length",
  "Help",
];

test("a first visit is offered the tour, which walks every stop and can be replayed", async ({
  page,
}) => {
  await page.goto(SIM);
  const offer = page.getByRole("region", { name: "A tour of the simulation screen" });
  await expect(offer).toContainText("New here? Take a short tour of this screen.");
  await offer.getByRole("button", { name: "Take the tour" }).click();

  const card = page.locator("[data-tour-card]");
  for (const [i, title] of STOPS.entries()) {
    await expect(card.getByRole("heading", { name: title })).toBeVisible();
    await expect(card).toContainText(`Stop ${i + 1} of ${STOPS.length}`);
    // The spotlight sits on a part that is on screen.
    const spot = await page.locator("[data-tour-spot]").boundingBox();
    expect(spot?.width).toBeGreaterThan(10);
    await card.getByRole("button", { name: i === STOPS.length - 1 ? "Finish" : "Next" }).click();
  }
  await expect(card).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "The tour is in Help" })).toBeVisible();

  // Not offered again; replayed from Help, and the keys work.
  await page.reload();
  await expect(page.getByText("New here?")).toHaveCount(0);
  await page.getByRole("button", { name: "Help" }).click();
  await page.getByRole("button", { name: "Take the tour" }).click();
  await expect(card.getByRole("heading", { name: STOPS[0]! })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(card.getByRole("heading", { name: STOPS[1]! })).toBeVisible();
  // They work before focus has reached the card, too.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("ArrowLeft");
  await expect(card.getByRole("heading", { name: STOPS[0]! })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
});

test("the tour can be skipped, or put off", async ({ page }) => {
  await page.goto(SIM);
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("New here?")).toHaveCount(0);
  await page.getByRole("button", { name: "Help" }).click();
  await page.getByRole("button", { name: "Take the tour" }).click();
  await page.getByRole("button", { name: "Skip the tour" }).click();
  await expect(page.locator("[data-tour-card]")).toHaveCount(0);
});

test("put off on one simulation, the tour is not offered on the next", async ({ page }) => {
  await page.goto(SIM);
  await page.getByRole("button", { name: "Not now" }).click();
  await page.goto(`${WEB}/simulations/lenses`);
  await expect(page.locator(".sim-bench .iso-stage svg").first()).toBeAttached();
  await page.waitForTimeout(500);
  await expect(page.getByText("New here?")).toHaveCount(0);
});
