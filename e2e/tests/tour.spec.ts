import { expect, test } from "@playwright/test";

import { LAB } from "./walk";

test("a first visit offers a short tour of the lab, which can be replayed from Help", async ({
  page,
}, info) => {
  await page.goto(LAB);
  const offer = page.getByRole("region", { name: "A tour of the lab" });
  await expect(offer).toBeVisible();
  await offer.getByRole("button", { name: "Take the tour" }).click();
  const tour = page.getByRole("dialog", { name: "Tour of the lab" });
  await expect(tour).toContainText("This is your bench");
  for (const title of ["The coach", "Your eight steps", "The camera", "Help"]) {
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(tour).toContainText(title);
  }
  await tour.getByRole("button", { name: "Finish" }).click();
  const picker = page.getByRole("dialog", { name: "Where should we start?" });
  await expect(picker).toContainText("We suggest Simple pendulum.");
  await picker.getByRole("button", { name: "Stay here" }).click();

  // Offered once on this device.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "How strong is gravity where you stand?" }),
  ).toBeVisible();
  await expect(offer).toHaveCount(0);

  // Replayed from Help.
  test.skip(info.project.name === "phone", "Help sits in the rail on a wide screen");
  await page.getByRole("button", { name: "Help" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: /Take the tour/ }).click();
  await expect(tour).toContainText("This is your bench");
  await page.keyboard.press("Escape");
  await expect(tour).toHaveCount(0);
});
