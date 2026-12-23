import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";
import { more, onDevice, openSim } from "./sims";

// Simulations are kept on a device once opened (ADR 0066, ADR 0068).
test.describe.configure({ timeout: 120_000 });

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
});

test("the Simulations page says nothing about offline until a visitor needs it", async ({
  page,
}) => {
  await page.goto(`${WEB}/simulations`);
  await expect(page.getByRole("heading", { level: 1, name: "Simulations" })).toBeVisible();
  await expect(page.getByRole("button", { name: /offline/ })).toHaveCount(0);
  await expect(page.getByText(/on this device/)).toHaveCount(0);
});
