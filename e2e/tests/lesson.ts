import { expect, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

/**
 * The lesson details (LessonDetails board) after a beginner's whole run: the lab's button says
 * every goal is done, the list shows each ticked, the experiment page shows the same from this
 * device, and Review says what was learned, with the mistake put right where there was one.
 */
export async function expectGoalsTicked(
  page: Page,
  experiment: string,
  goals: number,
  putRight?: string,
) {
  await page.goto(`${WEB}/lab/${experiment}`);
  // Folded once Build has begun: the list opens from its button.
  const button = page.getByRole("button", { name: /^You’ll learn/ });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  const list = page.getByRole("region", { name: "You’ll learn" });
  await expect(list.locator("[data-goal]")).toHaveCount(goals);
  // Named, so a goal that did not tick says which and why.
  const states = await list
    .locator("[data-goal]")
    .evaluateAll((els) =>
      els.map((e) => `${e.getAttribute("data-goal")}: ${e.getAttribute("data-state")}`),
    );
  expect(states.filter((s) => !/: (done|put-right)$/.test(s))).toEqual([]);
  await expect(button).toHaveAccessibleName(`You’ll learn ${goals} of ${goals} done`);
  if (putRight)
    await expect(list.locator(`[data-goal="${putRight}"]`)).toHaveAttribute(
      "data-state",
      "put-right",
    );

  await page.goto(`${WEB}/lab/${experiment}/review`);
  const learned = page.getByRole("region", { name: "What you learned" });
  await expect(learned.locator("[data-goal]")).toHaveCount(goals);
  if (putRight)
    await expect(learned.locator(`[data-goal="${putRight}"]`)).toContainText("put right");

  await page.goto(`${WEB}/experiments/${experiment}`);
  await expect(page.locator('[data-goal][data-done="true"]')).toHaveCount(goals);
  await expect(
    page.getByText(`On this device: ${goals} of ${goals} ticked in your last attempt.`),
  ).toBeVisible();
}
